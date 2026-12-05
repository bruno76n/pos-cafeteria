import { ahoraISO } from '@/dominio/fechas';
import { TABLAS_ULTIMO_GANA } from '@/dominio/reglasServidor';
import type { ConfigGeneral, Operacion, RegistrosPorTabla, TablaSync } from '@/dominio/tipos';
import { bd, type OperacionOutbox } from '../bd';

// Base de toda escritura: guarda el registro y agrega su operación a la outbox en UNA sola
// transacción de Dexie, y avisa al motor de sync. Nada de fetch: la red la toca solo sync.ts.

const oyentes = new Set<() => void>();

/** El motor de sync se suscribe para subir 1 s después de cada escritura. */
export function alEscribir(oyente: () => void): () => void {
  oyentes.add(oyente);
  return () => oyentes.delete(oyente);
}

export function avisar() {
  for (const o of oyentes) o();
}

export function operacion(
  tabla: TablaSync,
  tipo: Operacion['tipo'],
  registroId: string,
  datos: object,
): OperacionOutbox {
  return {
    id: crypto.randomUUID(),
    tabla,
    tipo,
    registroId,
    datos: datos as Record<string, unknown>,
    creadaEn: ahoraISO(),
    intentos: 0,
    ultimoError: null,
  };
}

export type SinFecha<T> = Omit<T, 'actualizadoEn'>;

export type TablaCatalogo = 'categorias' | 'gruposModificadores' | 'ingredientes' | 'productos';

/** Crea un registro nuevo (ventas, movimientos, devoluciones, turnos o catálogo). */
export async function crear<T extends TablaSync>(tabla: T, registro: SinFecha<RegistrosPorTabla[T]>) {
  const completo = { ...registro, actualizadoEn: ahoraISO() } as RegistrosPorTabla[T];
  await bd.transaction('rw', bd.tabla(tabla), bd.outbox, async () => {
    await bd.tabla(tabla).add(completo as never);
    await bd.outbox.add(operacion(tabla, 'crear', completo.id, completo));
  });
  avisar();
  return completo;
}

/**
 * Guarda un registro completo de catálogo o configuración (gana el último en el servidor).
 * Crea si no existe; si existe, lo reemplaza.
 */
export async function guardar<T extends TablaSync>(tabla: T, registro: SinFecha<RegistrosPorTabla[T]>) {
  if (!TABLAS_ULTIMO_GANA.includes(tabla))
    throw new Error(`${tabla} no se guarda completo; usa crear/actualizar`);
  const completo = { ...registro, actualizadoEn: ahoraISO() } as RegistrosPorTabla[T];
  await bd.transaction('rw', bd.tabla(tabla), bd.outbox, async () => {
    const existe = await bd.tabla(tabla).get(completo.id);
    await bd.tabla(tabla).put(completo as never);
    await bd.outbox.add(operacion(tabla, existe ? 'actualizar' : 'crear', completo.id, completo));
  });
  avisar();
  return completo;
}

/** Guarda la configuración general completa (gana el último cambio). */
export const guardarConfig = (datos: ConfigGeneral) => guardar('config', { id: 'general', datos });

/** Guarda varios registros completos de catálogo en una sola transacción (p. ej. al reordenar). */
export async function guardarVarios<T extends TablaCatalogo>(
  tabla: T,
  registros: SinFecha<RegistrosPorTabla[T]>[],
) {
  const ahora = ahoraISO();
  const completos = registros.map((r) => ({ ...r, actualizadoEn: ahora }) as RegistrosPorTabla[T]);
  await bd.transaction('rw', bd.tabla(tabla), bd.outbox, async () => {
    await bd.tabla(tabla).bulkPut(completos as never);
    await bd.outbox.bulkAdd(completos.map((r) => operacion(tabla, 'actualizar', r.id, r)));
  });
  avisar();
}

/** Cambia campos de un registro (ventas: estado, cancelación, devuelto; movimientos: anulación; turnos). */
export async function actualizar<T extends 'ventas' | 'movimientos' | 'turnos'>(
  tabla: T,
  id: string,
  cambios: Partial<SinFecha<RegistrosPorTabla[T]>>,
) {
  const conFecha = { ...cambios, actualizadoEn: ahoraISO() };
  await bd.transaction('rw', bd.tabla(tabla), bd.outbox, async () => {
    const n = await bd.tabla(tabla).update(id, conFecha as never);
    if (n === 0) throw new Error(`No existe ${tabla}/${id}`);
    await bd.outbox.add(operacion(tabla, 'actualizar', id, conFecha));
  });
  avisar();
}

/** Borra categorías, grupos, ingredientes o productos (las ventas guardan copia). */
export async function borrar(tabla: TablaCatalogo, id: string) {
  await bd.transaction('rw', bd.tabla(tabla), bd.outbox, async () => {
    await bd.tabla(tabla).delete(id);
    await bd.outbox.add(operacion(tabla, 'borrar', id, { actualizadoEn: ahoraISO() }));
  });
  avisar();
}
