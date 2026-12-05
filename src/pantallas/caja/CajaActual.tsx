import { ChevronRight } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { Boton } from '@/componentes/Boton';
import { Campo } from '@/componentes/Campo';
import { CampoDinero } from '@/componentes/CampoDinero';
import { Fila } from '@/componentes/Fila';
import { Panel } from '@/componentes/Panel';
import { Pantalla } from '@/componentes/Pantalla';
import { Switch } from '@/componentes/Switch';
import { Tabla } from '@/componentes/Tabla';
import { TablaCifras } from '@/componentes/TablaCifras';
import {
  useCortes,
  useCuentasAbiertas,
  useDatosDelTurno,
  useDispositivoActual,
  useTurnoAbierto,
} from '@/datos/consultas';
import { cerrarTurno } from '@/datos/escrituras';
import { useVentasPorSubir } from '@/datos/estadoSync';
import { avisoCajaAbierta, resumirTurno, textoDiferencia, totalConteo } from '@/dominio/caja';
import { avisoCuentasAbiertas } from '@/dominio/cuentas';
import { formatearDinero } from '@/dominio/dinero';
import { diaLocal, formatearFechaHora, formatearHora } from '@/dominio/fechas';
import type { Movimiento, ResumenTurno, Turno } from '@/dominio/tipos';
import { useAutorizar } from '@/estado/autorizacion';
import { refUsuario, useUsuarioActivo } from '@/estado/sesion';
import { Aviso } from '@/componentes/Aviso';
import { BotonesMovimiento } from './componentes/BotonesMovimiento';
import { PasosCierre } from './componentes/PasosCierre';
import { ordenarMovimientos, TablaMovimientos } from './componentes/TablaMovimientos';
import { Vacio } from '@/componentes/Vacio';
import { ConteoPorDenominaciones } from './ConteoEfectivo';
import { CorteCerrado } from './CorteCerrado';
import { DialogoMovimiento } from './DialogoMovimiento';
import { claseTono } from './diferencia';
import { filasEfectivo, textoTurno, ventasPorMetodo, type VentasDeMetodo } from './filasResumen';
import { FormularioAbrirCaja } from './FormularioAbrirCaja';

/**
 * Panel derecho "Efectivo en caja": de dónde sale el esperado y, al cerrar, lo contado y la
 * diferencia en vivo. El esperado solo con `verEsperado` (puede cerrar caja o ver reportes).
 */
function PanelEfectivo({
  resumen,
  verEsperado,
  cierre,
  className = '',
}: {
  resumen: ResumenTurno;
  verEsperado: boolean;
  className?: string;
  cierre?: {
    contado: number;
    yaContado: boolean;
    nota: string;
    alCambiarNota: (nota: string) => void;
    porSubir: number;
    /** Botón para cerrar en celular, donde no cabe en la barra. */
    boton: ReactNode;
  };
}) {
  const diferencia = textoDiferencia(resumen.diferencia ?? 0);
  return (
    <Panel titulo="Efectivo en caja" etiqueta="Efectivo en caja" className={className}>
      <div className="flex flex-col gap-4">
        <TablaCifras filas={filasEfectivo(resumen)} className="-mt-2.5" />
        {verEsperado ? (
          <div className="flex flex-col rounded-boton bg-fondo px-4 py-1">
            <div className="flex items-baseline justify-between gap-4 py-2.5">
              <span className="font-extrabold">Efectivo esperado</span>
              <span className="cifras text-seccion font-extrabold">
                {formatearDinero(resumen.efectivoEsperado)}
              </span>
            </div>
            {cierre && (
              <>
                <div className="flex items-baseline justify-between gap-4 border-t border-borde py-2.5">
                  <span className="font-semibold">Efectivo contado</span>
                  <span className="cifras text-producto font-extrabold">
                    {formatearDinero(cierre.contado)}
                  </span>
                </div>
                <div className="flex flex-col gap-0.5 border-t border-borde pt-2.5 pb-3">
                  <span className="text-etiqueta font-bold text-secundario">Diferencia</span>
                  <p
                    role="status"
                    aria-label="Diferencia"
                    className={`cifras leading-tight font-extrabold ${
                      cierre.yaContado
                        ? `text-total ${claseTono(diferencia.tono)}`
                        : 'text-seccion text-secundario'
                    }`}
                  >
                    {cierre.yaContado ? diferencia.texto : 'Cuenta el efectivo'}
                  </p>
                </div>
              </>
            )}
          </div>
        ) : (
          <p className="text-etiqueta text-secundario">
            Cuánto debe haber solo lo ve quien puede cerrar caja o ver reportes.
          </p>
        )}
        {cierre && (
          <>
            <Campo
              etiqueta="Nota (opcional)"
              value={cierre.nota}
              maxLength={200}
              placeholder="Por ejemplo: faltó cambio"
              onChange={(e) => cierre.alCambiarNota(e.target.value)}
            />
            {cierre.porSubir > 0 && (
              <Aviso>
                Hay {cierre.porSubir} {cierre.porSubir === 1 ? 'venta' : 'ventas'} por subir; se subirán
                solas.
              </Aviso>
            )}
            {cierre.boton}
          </>
        )}
      </div>
    </Panel>
  );
}

/** Ventas del turno por forma de pago: cuántas y cuánto, más cancelaciones y devoluciones. */
function PanelVentas({
  resumen,
  metodos,
  className = '',
}: {
  resumen: ResumenTurno;
  metodos: VentasDeMetodo[];
  className?: string;
}) {
  type FilaVenta = { id: string; nombre: string; cantidad: number; importe: string; tenue?: boolean };
  const filas: FilaVenta[] = [
    ...metodos.map((m) => ({
      id: m.metodo,
      nombre: m.nombre,
      cantidad: m.ventas,
      importe: formatearDinero(m.importe),
    })),
    {
      id: 'cancelaciones',
      nombre: 'Cancelaciones',
      cantidad: resumen.cancelaciones.cantidad,
      importe: formatearDinero(resumen.cancelaciones.importe),
      tenue: true,
    },
    {
      id: 'devoluciones',
      nombre: 'Devoluciones',
      cantidad: resumen.devoluciones.cantidad,
      importe: formatearDinero(resumen.devoluciones.importe),
      tenue: true,
    },
  ];
  return (
    <Panel
      titulo="Ventas del turno"
      detalle="por forma de pago"
      sinRelleno
      className={className}
      acciones={
        <p className="flex items-baseline gap-2">
          <span className="text-secundario">Ventas ({resumen.ventas})</span>
          <span className="cifras text-producto font-extrabold">{formatearDinero(resumen.totalVendido)}</span>
        </p>
      }
    >
      <Tabla<FilaVenta>
        etiqueta="Ventas del turno por forma de pago"
        filas={filas}
        clave={(f) => f.id}
        columnas={[
          {
            titulo: 'Forma de pago',
            celda: (f) => <span className={f.tenue ? 'text-secundario' : 'font-semibold'}>{f.nombre}</span>,
          },
          {
            titulo: 'Cantidad',
            alinear: 'derecha',
            celda: (f) => <span className="text-secundario">{f.cantidad}</span>,
          },
          {
            titulo: 'Importe',
            alinear: 'derecha',
            ancho: 'w-36',
            celda: (f) => <span className={f.tenue ? 'text-secundario' : 'font-bold'}>{f.importe}</span>,
          },
        ]}
      />
    </Panel>
  );
}

/**
 * Caja abierta y cierre en la misma pantalla (a pedido de Bruno, quien cierra ve cuánto debe haber):
 * a la izquierda el cierre por pasos (cuentas abiertas, contar efectivo), los movimientos y las
 * ventas del turno; a la derecha, fijo, el efectivo en caja con lo contado y la diferencia en vivo
 * (en vertical va justo debajo del conteo). "Cerrar caja" va en la barra, deshabilitado hasta contar.
 *
 * Las e2e buscan aquí por texto "Efectivo esperado", "Gastos" y "Ventas (N)" (y su cifra en el
 * elemento padre): cada uno debe aparecer una sola vez en la pantalla, también en los vacíos.
 */
function CajaAbierta({ turno, alCerrar }: { turno: Turno; alCerrar: (cerrado: Turno) => void }) {
  const datos = useDatosDelTurno(turno.id);
  const { usuario, puede } = useUsuarioActivo();
  const autorizar = useAutorizar();
  const porSubir = useVentasPorSubir();
  const cuentasAbiertas = useCuentasAbiertas();
  const [registrando, setRegistrando] = useState<Movimiento['tipo'] | null>(null);
  const [autorizado, setAutorizado] = useState(false);
  const [modo, setModo] = useState<'denominaciones' | 'total'>('denominaciones');
  const [conteo, setConteo] = useState<Record<string, number>>({});
  const [total, setTotal] = useState<number | null>(null);
  const [nota, setNota] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!datos || !usuario) return null;

  const puedeCerrar = puede('cerrarCaja') || autorizado;
  const contado = modo === 'denominaciones' ? totalConteo(conteo) : (total ?? 0);
  const yaContado = modo === 'total' ? total !== null : Object.values(conteo).some((n) => n > 0);
  const resumen = resumirTurno({ turno, ...datos, contado });
  const aviso = avisoCajaAbierta(turno.dia, diaLocal());
  const avisoCuentas = avisoCuentasAbiertas(cuentasAbiertas ?? []);
  const movimientos = ordenarMovimientos(datos.movimientos);

  async function cerrar() {
    setGuardando(true);
    setError(null);
    try {
      alCerrar(
        await cerrarTurno({
          turnoId: turno.id,
          usuario: refUsuario(usuario!),
          efectivoContado: contado,
          conteo: modo === 'denominaciones' ? conteo : undefined,
          nota,
        }),
      );
    } catch (e) {
      setError((e as Error).message);
      setGuardando(false);
    }
  }

  // En la barra; en celular no cabe junto a los movimientos y va al pie del panel de efectivo (solo
  // uno de los dos se ve a la vez).
  const botonCerrar = (className: string) => (
    <Boton
      variante="primario"
      tamano="principal"
      className={className}
      disabled={!puedeCerrar || !yaContado || guardando}
      onClick={cerrar}
    >
      Cerrar caja
    </Boton>
  );

  return (
    <Pantalla
      titulo="Caja"
      detalle={
        <>
          <span className="max-[1100px]:hidden">{textoTurno(turno, Boolean(aviso))}</span>
          <span className="min-[1100px]:hidden">Desde las {formatearHora(turno.abiertoEn)}</span>
        </>
      }
      acciones={
        <>
          <BotonesMovimiento alElegir={setRegistrando} />
          {botonCerrar('max-sm:hidden')}
        </>
      }
    >
      {aviso && <Aviso rol="alert">{aviso}</Aviso>}
      {error && (
        <Aviso tono="error" rol="alert" ayuda="Vuelve a intentarlo; lo contado sigue aquí.">
          No se pudo cerrar la caja: {error}
        </Aviso>
      )}
      {/* Una sola rejilla: en horizontal el efectivo ocupa la columna derecha (fijo); en vertical va
          después del conteo y antes de movimientos y ventas. */}
      <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_380px]">
        <Panel
          titulo="Cerrar caja"
          etiqueta="Cerrar caja"
          sinRelleno
          className="min-w-0 overflow-visible! lg:col-start-1"
          acciones={
            puedeCerrar && (
              <Switch
                etiqueta="Cómo contar"
                valor={modo}
                alCambiar={setModo}
                opciones={[
                  { valor: 'denominaciones', texto: 'Por denominaciones' },
                  { valor: 'total', texto: 'Capturar total' },
                ]}
              />
            )
          }
        >
          <div className="flex flex-col gap-4 px-5 pt-4 pb-4">
            <PasosCierre paso={yaContado ? 3 : 2} cuentasAbiertas={cuentasAbiertas?.length ?? 0} />
            {avisoCuentas && <Aviso rol="status">{avisoCuentas}</Aviso>}
          </div>
          {!puedeCerrar ? (
            <div className="flex flex-col items-start gap-3 border-t border-divisor px-5 py-5">
              <p className="text-secundario">
                Tu usuario no puede cerrar caja. Pide a alguien que pueda que escriba su PIN.
              </p>
              <Boton
                variante="primario"
                tamano="principal"
                onClick={async () => setAutorizado(Boolean(await autorizar('cerrarCaja')))}
              >
                Pedir autorización para cerrar caja
              </Boton>
            </div>
          ) : modo === 'denominaciones' ? (
            <div className="@container pb-5">
              <ConteoPorDenominaciones conteo={conteo} alCambiar={setConteo} />
            </div>
          ) : (
            <div className="border-t border-divisor px-5 py-5">
              <CampoDinero
                etiqueta="Efectivo contado"
                valor={total}
                alCambiar={setTotal}
                ayuda="Escribe el total de billetes y monedas que hay en la caja."
                className="max-w-sm"
              />
            </div>
          )}
        </Panel>
        <PanelEfectivo
          className="lg:sticky lg:top-0 lg:col-start-2 lg:row-span-3 lg:row-start-1"
          resumen={resumen}
          verEsperado={puedeCerrar || puede('verReportes')}
          cierre={
            puedeCerrar
              ? {
                  contado,
                  yaContado,
                  nota,
                  alCambiarNota: setNota,
                  porSubir,
                  boton: botonCerrar('w-full sm:hidden'),
                }
              : undefined
          }
        />
        <Panel titulo="Movimientos del turno" sinRelleno className="min-w-0 lg:col-start-1">
          <TablaMovimientos
            movimientos={movimientos}
            vacio={
              <Vacio titulo="Todavía no hay movimientos en este turno.">
                Registra una entrada, un retiro o un gasto con los botones de arriba.
              </Vacio>
            }
          />
        </Panel>
        <PanelVentas
          className="min-w-0 lg:col-start-1"
          resumen={resumen}
          metodos={ventasPorMetodo(datos.ventas, resumen)}
        />
      </div>
      {registrando && (
        <DialogoMovimiento turno={turno} tipo={registrando} alCerrar={() => setRegistrando(null)} />
      )}
    </Pantalla>
  );
}

/** Caja cerrada: abrir con el fondo inicial y, si hay, el último corte de esta tablet. */
function CajaCerrada({ dispositivoId }: { dispositivoId: string }) {
  const cortes = useCortes();
  const ultimo = cortes?.find((t) => t.dispositivoId === dispositivoId);
  const dif = textoDiferencia(ultimo?.resumen?.diferencia ?? 0);
  return (
    <Pantalla titulo="Caja" detalle="Cerrada">
      <div className="mx-auto flex w-full max-w-md flex-col gap-3 pt-4">
        <Panel titulo="La caja está cerrada" etiqueta="Abrir caja">
          <div className="flex flex-col gap-4">
            <p className="text-secundario">Escribe con cuánto efectivo empieza el turno y abre la caja.</p>
            <FormularioAbrirCaja />
          </div>
        </Panel>
        {ultimo && (
          <Panel titulo="Último corte" detalle={ultimo.dispositivoNombre}>
            <div className="-my-2">
              <Fila etiqueta="Cerró" descripcion={ultimo.cerradoEn && formatearFechaHora(ultimo.cerradoEn)}>
                <span className="font-semibold">{ultimo.cerradoPor?.nombre ?? '—'}</span>
              </Fila>
              <Fila etiqueta="Diferencia">
                <b className={claseTono(dif.tono)}>{dif.texto}</b>
              </Fila>
              <Link
                to={`/caja/cortes/${ultimo.id}`}
                className="flex min-h-[52px] items-center justify-between font-bold"
              >
                Ver el corte <ChevronRight aria-hidden size={20} />
              </Link>
            </div>
          </Panel>
        )}
      </div>
    </Pantalla>
  );
}

export function CajaActual() {
  const dispositivo = useDispositivoActual();
  const turno = useTurnoAbierto(dispositivo?.id);
  // Al cerrar, el turno deja de estar abierto: se conserva para mostrar el corte.
  const [cerrado, setCerrado] = useState<Turno | null>(null);

  if (cerrado) return <CorteCerrado turno={cerrado} alSalir={() => setCerrado(null)} />;
  if (dispositivo && (dispositivo.tipo === 'consulta' || !dispositivo.activo)) {
    return (
      <Pantalla titulo="Caja">
        <Panel className="mx-auto w-full max-w-xl">
          <Vacio titulo={dispositivo.activo ? 'Esta tablet es de consulta' : 'Esta tablet está desactivada'}>
            {dispositivo.activo
              ? 'Este dispositivo es de consulta: no tiene caja. Revisa los cortes de caja.'
              : 'Esta tablet está desactivada: no vende ni abre caja. Actívala desde otra tablet en Configuración › Dispositivo.'}
          </Vacio>
        </Panel>
      </Pantalla>
    );
  }
  if (turno === undefined || !dispositivo) return null;
  if (!turno) return <CajaCerrada dispositivoId={dispositivo.id} />;
  return <CajaAbierta key={turno.id} turno={turno} alCerrar={setCerrado} />;
}
