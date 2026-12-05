import type { Table } from 'dexie';
import { LIMITE_OPERACIONES_POR_LOTE, TABLAS_SYNC } from '@/dominio/esquemas';
import { ahoraISO, DIAS_LOCALES, diaLocal, sumarDias } from '@/dominio/fechas';
import type { FilaPull, TablaSync } from '@/dominio/tipos';
import { api, ErrorApi, type ClienteApi } from './api';
import { bd, guardarMeta, leerMeta, type Meta, type OperacionOutbox } from './bd';
import { alEscribir } from './escrituras';
import {
  marcarErrorServidor,
  marcarExito,
  marcarMensaje,
  marcarSinRed,
  useEstadoSync,
  type DireccionSync,
} from './estadoSync';

// Motor de sincronización (docs/02-arquitectura.md §6). Único lugar, junto con el login,
// que toca la red. Push de la outbox en lotes y pull paginado por rev.

/** Esperas crecientes tras errores de red o del servidor (cada dirección lleva la suya). */
export const ESPERAS_MS = [5_000, 15_000, 30_000, 60_000];
const INTERVALO_MS = 15_000;
const RETARDO_TRAS_ESCRITURA_MS = 1_000;

export const MENSAJE_SESION_EXPIRADA = 'La sesión de este dispositivo expiró. Vuelve a iniciar sesión.';

/** error-red: sin respuesta (sin red o timeout). error-servidor: el servidor respondió con error. */
export type ResultadoSync =
  'ok' | 'sin-sesion' | 'sesion-expirada' | 'error-red' | 'error-servidor' | 'en-espera';

const clave = (tabla: TablaSync, id: string) => `${tabla}:${id}`;

/** Tablas que se limpian por antigüedad (las que tienen `dia`). */
const TABLAS_CON_DIA = [
  'ventas',
  'movimientos',
  'devoluciones',
  'turnos',
  'cuentasVenta',
  'pedidos',
] as const;
type RegistroConDia = { id: string; dia: string; estado?: string; cuentaId?: string };

/** El servidor acepta cuerpos de hasta 2 MB; los lotes se quedan por debajo con margen. */
export const MAXIMO_BYTES_LOTE = 1_500_000;

/** Operaciones en orden hasta 100 o ~1.5 MB (siempre al menos una). */
export function armarLote(pendientes: OperacionOutbox[], unaPorUna = false): OperacionOutbox[] {
  const lote: OperacionOutbox[] = [];
  let bytes = 0;
  for (const op of pendientes) {
    const tamano = JSON.stringify(op.datos).length;
    if (lote.length > 0 && (unaPorUna || bytes + tamano > MAXIMO_BYTES_LOTE)) break;
    lote.push(op);
    bytes += tamano;
  }
  return lote;
}

/** Espera creciente tras fallos seguidos de una dirección (push o pull). */
class Espera {
  private fallos = 0;
  private hasta = 0;

  constructor(private readonly ahora: () => number) {}

  get ms(): number {
    return this.fallos === 0 ? 0 : ESPERAS_MS[Math.min(this.fallos, ESPERAS_MS.length) - 1]!;
  }

  get activa(): boolean {
    return this.ahora() < this.hasta;
  }

  fallo() {
    this.fallos += 1;
    this.hasta = this.ahora() + this.ms;
  }

  exito() {
    this.fallos = 0;
    this.hasta = 0;
  }
}

export class MotorSync {
  private pushEnCurso: Promise<ResultadoSync> | null = null;
  private pullEnCurso: Promise<ResultadoSync> | null = null;
  /** Separadas: un pull que falla no debe retrasar la subida de las ventas (ni al revés). */
  private readonly esperaPush: Espera;
  private readonly esperaPull: Espera;
  private temporizadores: ReturnType<typeof setTimeout>[] = [];
  private limpiezas: (() => void)[] = [];

  constructor(
    private readonly cliente: ClienteApi = api,
    ahora: () => number = Date.now,
  ) {
    this.esperaPush = new Espera(ahora);
    this.esperaPull = new Espera(ahora);
  }

  /** Espera antes del siguiente push según sus fallos seguidos (0 si no hay fallos). */
  get esperaMs(): number {
    return this.esperaPush.ms;
  }

  /** Espera antes del siguiente pull según sus fallos seguidos. */
  get esperaPullMs(): number {
    return this.esperaPull.ms;
  }

  private async token(): Promise<string | null> {
    const sesion = await leerMeta('sesion');
    return sesion && !sesion.expirada ? sesion.token : null;
  }

  private async expirarSesion(sesion: Meta['sesion'] | undefined) {
    if (sesion) await guardarMeta('sesion', { ...sesion, expirada: true });
    marcarMensaje(MENSAJE_SESION_EXPIRADA);
  }

  private espera(direccion: DireccionSync): Espera {
    return direccion === 'push' ? this.esperaPush : this.esperaPull;
  }

  /** Sin respuesta → "Sin conexión"; el servidor respondió con error → "Error de sincronización". */
  private registrarFallo(direccion: DireccionSync, error: ErrorApi): ResultadoSync {
    this.espera(direccion).fallo();
    if (error.tipo === 'red') {
      marcarSinRed(error.message);
      return 'error-red';
    }
    marcarErrorServidor(direccion, error.status ? `${error.message} (${error.status})` : error.message);
    return 'error-servidor';
  }

  private registrarExito(direccion: DireccionSync) {
    this.espera(direccion).exito();
    marcarExito(direccion);
  }

  /** GET /api/salud: barato y sin sesión. Si responde, la red volvió. */
  private async comprobarConexion(): Promise<boolean> {
    try {
      await this.cliente.salud();
      marcarExito();
      return true;
    } catch (error) {
      if (!(error instanceof ErrorApi)) throw error;
      if (error.tipo === 'red') return false;
      // El servidor contestó (con error): la red funciona; el push y el pull dirán qué falla.
      marcarExito();
      return true;
    }
  }

  /** Sube la outbox en orden, en lotes de hasta 100. Solo un push a la vez. */
  push(opciones: { forzar?: boolean } = {}): Promise<ResultadoSync> {
    this.pushEnCurso ??= this.hacerPush(opciones.forzar ?? false).finally(() => {
      this.pushEnCurso = null;
    });
    return this.pushEnCurso;
  }

  private async hacerPush(forzar: boolean): Promise<ResultadoSync> {
    if (!forzar && this.esperaPush.activa) return 'en-espera';
    // Tras un 400/413 o un 5xx se manda una por una para aislar la operación que falla: las
    // anteriores suben y la cola no se queda reintentando el lote completo.
    let unaPorUna = false;
    for (;;) {
      const sesion = await leerMeta('sesion');
      const token = await this.token();
      if (!token) return sesion ? 'sesion-expirada' : 'sin-sesion';
      const lote = armarLote(
        await bd.outbox.orderBy('orden').limit(LIMITE_OPERACIONES_POR_LOTE).toArray(),
        unaPorUna,
      );
      if (lote.length === 0) return 'ok';

      try {
        const operaciones = lote.map(({ orden: _o, intentos: _i, ultimoError: _u, ...op }) => op);
        const { resultados } = await this.cliente.push(token, operaciones);
        const sinRespuesta = await this.aplicarResultados(lote, resultados);
        if (sinRespuesta > 0) throw new ErrorApi('servidor', 'Respuesta incompleta del servidor.');
        this.registrarExito('push');
      } catch (error) {
        if (!(error instanceof ErrorApi)) throw error;
        if (error.tipo === 'sesion') {
          await this.expirarSesion(sesion);
          return 'sesion-expirada';
        }
        if (error.tipo === 'peticion') {
          // El servidor no acepta el lote (inválido o demasiado grande): no se reintenta igual.
          if (lote.length > 1) {
            unaPorUna = true;
          } else {
            await this.aplicarResultados(lote, [
              { id: lote[0]!.id, resultado: 'rechazada', motivo: error.message },
            ]);
          }
          continue;
        }
        if (error.tipo === 'servidor' && lote.length > 1) {
          unaPorUna = true;
          continue;
        }
        await bd.outbox.bulkUpdate(
          lote.map((o) => ({
            key: o.orden!,
            changes: { intentos: o.intentos + 1, ultimoError: error.message },
          })),
        );
        return this.registrarFallo('push', error);
      }
    }
  }

  private async aplicarResultados(
    lote: OperacionOutbox[],
    resultados: { id: string; resultado: string; motivo?: string }[],
  ): Promise<number> {
    const porId = new Map(resultados.map((r) => [r.id, r]));
    let sinRespuesta = 0;
    await bd.transaction('rw', bd.outbox, bd.erroresSync, async () => {
      for (const op of lote) {
        const r = porId.get(op.id);
        if (!r) {
          sinRespuesta += 1; // se queda en la outbox para el siguiente intento
          continue;
        }
        if (r.resultado === 'rechazada') {
          await bd.erroresSync.put({
            id: op.id,
            tabla: op.tabla,
            tipo: op.tipo,
            registroId: op.registroId,
            datos: op.datos,
            creadaEn: op.creadaEn,
            motivo: r.motivo ?? 'Rechazada por el servidor.',
            fecha: ahoraISO(),
          });
        }
        await bd.outbox.delete(op.orden!);
      }
    });
    return sinRespuesta;
  }

  /** Baja los cambios del servidor desde el cursor, página por página. */
  pull(opciones: { forzar?: boolean } = {}): Promise<ResultadoSync> {
    this.pullEnCurso ??= this.hacerPull(opciones.forzar ?? false).finally(() => {
      this.pullEnCurso = null;
    });
    return this.pullEnCurso;
  }

  private async hacerPull(forzar: boolean): Promise<ResultadoSync> {
    const sesion = await leerMeta('sesion');
    const token = await this.token();
    if (!token) return sesion ? 'sesion-expirada' : 'sin-sesion';
    if (!forzar && this.esperaPull.activa) return 'en-espera';
    /** Tablas que el servidor no pudo leer: lo demás sí baja. */
    const tablasConError = new Map<string, string>();
    try {
      for (;;) {
        const desde = (await leerMeta('cursorPull')) ?? 0;
        const pagina = await this.cliente.pull(token, desde);
        await this.aplicarPagina(pagina.filas, pagina.rev);
        for (const e of pagina.errores ?? []) tablasConError.set(e.tabla, e.mensaje);
        if (!pagina.hayMas) break;
      }
    } catch (error) {
      if (error instanceof ErrorApi && error.tipo === 'sesion') {
        await this.expirarSesion(sesion);
        return 'sesion-expirada';
      }
      // Un error al guardar en la tablet también es de sincronización (y no de red).
      const e =
        error instanceof ErrorApi
          ? error
          : new ErrorApi('servidor', `No se pudieron guardar los cambios en esta tablet: ${String(error)}`);
      return this.registrarFallo('pull', e);
    }
    await guardarMeta('primerPullCompleto', true);
    if (tablasConError.size > 0) {
      // Sin espera creciente: las demás tablas siguen bajando con normalidad.
      this.esperaPull.exito();
      const mensajes = [...new Set(tablasConError.values())].join(' ');
      marcarErrorServidor(
        'pull',
        `No se pudieron bajar ${[...tablasConError.keys()].join(', ')}. ${mensajes}`,
      );
      return 'error-servidor';
    }
    this.registrarExito('pull');
    return 'ok';
  }

  /** Aplica una página del pull sin pisar registros con operaciones pendientes (lo local gana). */
  private async aplicarPagina(filas: FilaPull[], rev: number) {
    // Un servidor más nuevo puede mandar tablas que esta versión no conoce: se ignoran sin fallar.
    const conocidas = filas.filter((f) => (TABLAS_SYNC as readonly string[]).includes(f.tabla));
    const tablas = [...new Set(conocidas.map((f) => f.tabla))].map((t) => bd.tabla(t));
    await bd.transaction('rw', [bd.outbox, bd.meta, bd.dispositivos, ...tablas], async () => {
      const pendientes = new Set((await bd.outbox.toArray()).map((o) => clave(o.tabla, o.registroId)));
      const miDispositivo = await leerMeta('dispositivoId');
      for (const fila of conocidas) {
        const id = String(fila.registro.id);
        if (pendientes.has(clave(fila.tabla, id))) continue;
        const tabla = bd.tabla(fila.tabla);
        if (fila.borrado) {
          await tabla.delete(id);
          continue;
        }
        let registro = fila.registro;
        if (fila.tabla === 'dispositivos' && id === miDispositivo) {
          // El contador de folios local nunca retrocede.
          const local = await bd.dispositivos.get(id);
          const remoto = Number(registro.ultimoFolio ?? 0);
          registro = { ...registro, ultimoFolio: Math.max(remoto, local?.ultimoFolio ?? 0) };
        }
        await tabla.put(registro as never);
      }
      await guardarMeta('cursorPull', rev);
    });
  }

  /**
   * Push y luego pull. El pull corre aunque el push esté en espera o el servidor lo rechace (cada
   * uno lleva su espera); solo se salta si el push no tuvo respuesta. Sin conexión, antes de
   * reintentar se pregunta a /api/salud: si responde, se sincroniza de inmediato.
   */
  async sincronizar(opciones: { forzar?: boolean } = {}): Promise<ResultadoSync> {
    let forzar = opciones.forzar ?? false;
    if (!forzar && useEstadoSync.getState().sinRed && (await leerMeta('sesion'))) {
      if (!(await this.comprobarConexion())) return 'error-red';
      forzar = true;
    }
    const r = await this.push({ forzar });
    if (r === 'sesion-expirada' || r === 'sin-sesion' || r === 'error-red') return r;
    await this.limpiarAntiguos();
    const p = await this.pull({ forzar });
    return p === 'ok' ? r : p;
  }

  /**
   * Una vez al día: borra ventas, movimientos, devoluciones, turnos cerrados, cuentas no abiertas
   * y pedidos de hace más de 35 días que no tengan operaciones pendientes. Una cuenta abierta (y
   * sus pedidos) se conserva sin importar su antigüedad.
   */
  async limpiarAntiguos(hoy = diaLocal()): Promise<number> {
    if ((await leerMeta('ultimaLimpieza')) === hoy) return 0;
    const limite = sumarDias(hoy, -DIAS_LOCALES);
    let borrados = 0;
    await bd.transaction(
      'rw',
      [
        bd.ventas,
        bd.movimientos,
        bd.devoluciones,
        bd.turnos,
        bd.cuentasVenta,
        bd.pedidos,
        bd.outbox,
        bd.meta,
      ],
      async () => {
        const pendientes = new Set((await bd.outbox.toArray()).map((o) => clave(o.tabla, o.registroId)));
        const abiertas = new Set(await bd.cuentasVenta.where('estado').equals('abierta').primaryKeys());
        const sigueVigente = (tabla: TablaSync, r: RegistroConDia) =>
          (tabla === 'turnos' && r.estado === 'abierto') ||
          (tabla === 'cuentasVenta' && r.estado === 'abierta') ||
          (tabla === 'pedidos' && abiertas.has(r.cuentaId ?? ''));
        for (const tabla of TABLAS_CON_DIA) {
          const t = bd.tabla(tabla) as unknown as Table<RegistroConDia, string>;
          const viejos = await t
            .where('dia')
            .below(limite)
            .filter((r) => !pendientes.has(clave(tabla, r.id)) && !sigueVigente(tabla, r))
            .primaryKeys();
          await t.bulkDelete(viejos);
          borrados += viejos.length;
        }
        await guardarMeta('ultimaLimpieza', hoy);
      },
    );
    return borrados;
  }

  /** Arranca los disparadores: tras cada escritura, cada 15 s, al volver la red y al enfocar. */
  iniciar() {
    if (this.limpiezas.length > 0) return;
    const programar = (fn: () => void, ms: number) => {
      const t = setTimeout(() => {
        this.temporizadores = this.temporizadores.filter((x) => x !== t);
        fn();
      }, ms);
      this.temporizadores.push(t);
    };
    const tras = () => programar(() => void this.sincronizar(), RETARDO_TRAS_ESCRITURA_MS);
    const intervalo = setInterval(() => void this.sincronizar(), INTERVALO_MS);
    // El evento `online` no basta para decir "En línea": lo dice la respuesta del servidor.
    const enLinea = () => void this.sincronizar({ forzar: true });
    const sinLinea = () => marcarSinRed();
    const alEnfocar = () => {
      if (document.visibilityState === 'visible') void this.sincronizar();
    };
    window.addEventListener('online', enLinea);
    window.addEventListener('offline', sinLinea);
    document.addEventListener('visibilitychange', alEnfocar);
    this.limpiezas.push(
      alEscribir(tras),
      () => clearInterval(intervalo),
      () => window.removeEventListener('online', enLinea),
      () => window.removeEventListener('offline', sinLinea),
      () => document.removeEventListener('visibilitychange', alEnfocar),
    );
    void this.sincronizar({ forzar: true });
  }

  detener() {
    for (const l of this.limpiezas) l();
    for (const t of this.temporizadores) clearTimeout(t);
    this.limpiezas = [];
    this.temporizadores = [];
  }
}

export const motorSync = new MotorSync();
