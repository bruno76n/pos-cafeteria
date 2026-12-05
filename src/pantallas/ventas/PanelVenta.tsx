import { ChefHat, Printer, RotateCcw, X, XCircle } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Boton } from '@/componentes/Boton';
import { BotonCompartir } from '@/componentes/BotonCompartir';
import { Fila } from '@/componentes/Fila';
import { Panel } from '@/componentes/Panel';
import { VistaTicket } from '@/componentes/VistaTicket';
import {
  useConfig,
  useCuenta,
  useDevolucionesDeVenta,
  usePedidosDeCuenta,
  usePendientes,
  useTurno,
  useVenta,
} from '@/datos/consultas';
import { NOMBRE_METODO } from '@/dominio/cobro';
import { puedeCancelar, puedeDevolver } from '@/dominio/devoluciones';
import { formatearDinero } from '@/dominio/dinero';
import { formatearFechaHora, formatearHora } from '@/dominio/fechas';
import type { Pago } from '@/dominio/tipos';
import {
  construirComanda,
  datosDePedido,
  datosDeVenta,
  opcionesComanda,
  trabajosDePedido,
} from '@/impresion/comanda';
import { ticketATexto, ticketDeVenta } from '@/impresion/ticket';
import { useImpresora } from '@/impresion/usarImpresora';
import { InsigniaEstado, InsigniaPorSubir } from './componentes/Insignias';
import { DialogoCancelar, DialogoDevolucion } from './DialogosVenta';

/** Encabezado de sección dentro del panel (13/700 en tono tenue). */
function Subtitulo({ children }: { children: ReactNode }) {
  return <h3 className="mb-1 text-etiqueta font-bold text-tenue">{children}</h3>;
}

function detallePago(p: Pago): string | undefined {
  if (p.recibido !== undefined && p.recibido !== p.monto) return `Recibido ${formatearDinero(p.recibido)}`;
  if (p.referencia) return `Referencia ${p.referencia}`;
  return undefined;
}

/**
 * Detalle de la venta elegida (panel derecho de Ventas): estado, ticket, pago, cuenta, cancelación y
 * devoluciones; abajo, fijas, las acciones (Ticket, Comanda, Compartir, Devolución, Cancelar venta).
 */
export function PanelVenta({
  ventaId,
  alCerrar,
  className = '',
}: {
  ventaId: string;
  alCerrar: () => void;
  className?: string;
}) {
  const venta = useVenta(ventaId);
  const config = useConfig();
  const turno = useTurno(venta?.turnoId);
  const devoluciones = useDevolucionesDeVenta(venta?.id);
  const cuenta = useCuenta(venta?.cuentaId);
  const pedidos = usePedidosDeCuenta(venta?.cuentaId);
  const pendientes = usePendientes('ventas');
  const { imprimirTrabajos, error, fallo, imprimiendo, columnas } = useImpresora();
  const [cancelando, setCancelando] = useState(false);
  const [avisarCocina, setAvisarCocina] = useState(false);
  const [devolviendo, setDevolviendo] = useState(false);

  const cerrar = (
    <Boton variante="fantasma" className="w-12 shrink-0 px-0" aria-label="Cerrar detalle" onClick={alCerrar}>
      <X aria-hidden />
    </Boton>
  );

  if (venta === undefined || config === undefined || devoluciones === undefined) {
    return <Panel etiqueta="Venta" className={className} />;
  }
  if (!venta || !config) {
    return (
      <Panel titulo="Venta" acciones={cerrar} className={className}>
        <p className="py-10 text-center text-secundario">Esta venta no está en la tablet.</p>
      </Panel>
    );
  }

  const doc = ticketDeVenta(venta, config, { columnas });
  const cancelada = venta.estado === 'cancelada';
  // Solo si hay algo que se preparó (líneas que van a cocina).
  const comanda = construirComanda(datosDeVenta(venta), config, {
    columnas,
    cancelada,
    reimpresion: !cancelada,
  });
  const copiasComanda = opcionesComanda(config.ticket).copias;
  const imprimirComanda = () =>
    comanda && imprimirTrabajos([{ tipo: 'comanda', doc: comanda, copias: copiasComanda }]);
  // Una venta que viene de una cuenta reimprime la comanda de cada pedido; la anterior a las cuentas, la suya.
  const comandasDeCuenta = (pedidos ?? [])
    .filter((p) => p.tipo === 'normal')
    .flatMap((pedido) => {
      const trabajos = cuenta
        ? trabajosDePedido(
            datosDePedido(cuenta, pedido, { totalPedidos: pedidos?.length }),
            config,
            columnas,
            { reimpresion: true },
          )
        : [];
      return trabajos.length > 0 ? [{ pedido, trabajos }] : [];
    });
  const totalPedidos = pedidos?.length ?? 0;
  // Con un solo pedido, la comanda va con las acciones de abajo; con varios, una por pedido en "Cuenta".
  const comandaUnica = !cancelada && comandasDeCuenta.length === 1 && totalPedidos === 1;
  const variasComandas = !cancelada && !comandaUnica && comandasDeCuenta.length > 0;
  const comandaDirecta = comanda && (cancelada || !venta.cuentaId);
  const reintentarTicket = fallo?.fallidos.includes('ticket');

  // Abajo, en dos columnas; si quedan nones, la última ocupa el renglón (por eso la comanda cancelada,
  // el texto más largo, va después de Compartir).
  const acciones: ReactNode[] = [
    <Boton
      key="ticket"
      tamano="grande"
      disabled={imprimiendo}
      aria-label={reintentarTicket ? 'Reintentar ticket' : 'Reimprimir ticket'}
      onClick={() =>
        imprimirTrabajos([
          { tipo: 'ticket', doc: ticketDeVenta(venta, config, { columnas, reimpresion: true }) },
        ])
      }
    >
      <Printer aria-hidden size={20} className="shrink-0" />
      {reintentarTicket ? 'Reintentar' : 'Ticket'}
    </Boton>,
    <BotonCompartir key="compartir" titulo={`Ticket ${venta.folio}`} texto={ticketATexto(doc)} />,
  ];
  if (comandaDirecta || comandaUnica) {
    acciones.push(
      <Boton
        key="comanda"
        tamano="grande"
        disabled={imprimiendo}
        aria-label={cancelada ? 'Imprimir comanda cancelada' : 'Reimprimir comanda'}
        onClick={comandaDirecta ? imprimirComanda : () => imprimirTrabajos(comandasDeCuenta[0]!.trabajos)}
      >
        <ChefHat aria-hidden size={20} className="shrink-0" />
        {cancelada ? 'Comanda cancelada' : 'Comanda'}
      </Boton>,
    );
  }
  if (puedeDevolver(venta)) {
    acciones.push(
      <Boton key="devolucion" tamano="grande" onClick={() => setDevolviendo(true)}>
        <RotateCcw aria-hidden size={20} className="shrink-0" />
        Devolución
      </Boton>,
    );
  }
  if (puedeCancelar(venta, turno ?? undefined)) {
    acciones.push(
      <Boton key="cancelar" variante="peligro" tamano="grande" onClick={() => setCancelando(true)}>
        Cancelar venta
      </Boton>,
    );
  }

  return (
    <Panel etiqueta={`Venta ${venta.folio}`} sinRelleno className={className}>
      <div className="flex h-full flex-col">
        <header className="flex items-start gap-2 border-b border-borde py-3 pr-3 pl-5">
          <div className="flex min-w-0 flex-1 flex-col gap-1 pt-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-producto font-extrabold">Venta {venta.folio}</h2>
              <InsigniaEstado estado={venta.estado} />
              {pendientes?.has(venta.id) && <InsigniaPorSubir />}
            </div>
            <p className="cifras text-etiqueta text-secundario">
              {formatearFechaHora(venta.fecha)} · {venta.dispositivoNombre} · {venta.cajero.nombre}
            </p>
          </div>
          {cerrar}
        </header>

        <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-4">
          {error && (
            <div role="alert" className="rounded-bloque bg-error/5 p-4">
              <p className="font-semibold text-error">{error}</p>
              {fallo?.ayuda && <p className="text-secundario">{fallo.ayuda}</p>}
            </div>
          )}
          {avisarCocina && comanda && (
            <div role="status" className="flex flex-col gap-3 rounded-bloque bg-aviso-fondo p-4">
              <p className="flex gap-2 font-semibold">
                <ChefHat aria-hidden size={20} className="shrink-0 text-aviso" />
                Esta venta ya se mandó a cocina. Avisa en barra que no la preparen.
              </p>
              <Boton variante="primario" disabled={imprimiendo} onClick={imprimirComanda}>
                <ChefHat aria-hidden size={20} /> Imprimir aviso a cocina
              </Boton>
            </div>
          )}
          {venta.cancelacion && (
            <div className="flex gap-3 rounded-bloque bg-error/5 p-4">
              <XCircle aria-hidden size={20} className="mt-0.5 shrink-0 text-error" />
              <div className="flex flex-col">
                <p className="font-semibold">
                  Cancelada por {venta.cancelacion.usuario.nombre}
                  {venta.cancelacion.autorizadoPor
                    ? ` (autorizó ${venta.cancelacion.autorizadoPor.nombre})`
                    : ''}
                  : {venta.cancelacion.motivo}
                </p>
                <p className="cifras text-etiqueta text-secundario">
                  {formatearFechaHora(venta.cancelacion.fecha)}
                </p>
              </div>
            </div>
          )}

          <div className="flex justify-center rounded-bloque bg-fondo p-4">
            <VistaTicket
              doc={doc}
              className={`w-fit max-w-full ${doc.columnas > 32 ? '[&_.vista-ticket]:text-[10.5px]' : ''}`}
            />
          </div>

          {devoluciones.length > 0 && (
            <section aria-label="Devoluciones">
              <Subtitulo>Devoluciones</Subtitulo>
              {devoluciones.map((d) => (
                <Fila
                  key={d.id}
                  etiqueta={d.motivo}
                  descripcion={`${formatearFechaHora(d.fecha)} · ${NOMBRE_METODO[d.metodo]} · ${d.usuario.nombre}${
                    d.autorizadoPor ? ` (autorizó ${d.autorizadoPor.nombre})` : ''
                  }`}
                >
                  <span className="font-bold">−{formatearDinero(d.monto)}</span>
                </Fila>
              ))}
            </section>
          )}

          {venta.pagos.length > 0 && (
            <section aria-label="Pago">
              <Subtitulo>Pago</Subtitulo>
              {venta.pagos.map((p, i) => (
                <Fila key={i} etiqueta={NOMBRE_METODO[p.metodo]} descripcion={detallePago(p)}>
                  {formatearDinero(p.monto)}
                </Fila>
              ))}
              {venta.cambio > 0 && <Fila etiqueta="Cambio">{formatearDinero(venta.cambio)}</Fila>}
            </section>
          )}

          {venta.cuentaNumero !== undefined && (
            <section aria-label="Cuenta">
              <Subtitulo>
                Cuenta {venta.cuentaNumero}
                {cuenta?.nombre ? ` · ${cuenta.nombre}` : ''}
              </Subtitulo>
              {variasComandas ? (
                comandasDeCuenta.map(({ pedido, trabajos }) => (
                  <Fila
                    key={pedido.id}
                    etiqueta={`Comanda ${pedido.numero} de ${totalPedidos}`}
                    descripcion={`${formatearHora(pedido.fecha)} · ${pedido.enviadoPor.nombre}`}
                  >
                    <Boton
                      tamano="chico"
                      disabled={imprimiendo}
                      aria-label={`Reimprimir comanda ${pedido.numero} de ${totalPedidos}`}
                      onClick={() => imprimirTrabajos(trabajos)}
                    >
                      <ChefHat aria-hidden size={16} /> Reimprimir
                    </Boton>
                  </Fila>
                ))
              ) : (
                <Fila
                  etiqueta={totalPedidos === 1 ? '1 comanda' : `${totalPedidos} comandas`}
                  descripcion={cuenta ? `Abierta por ${cuenta.abiertaPor.nombre}` : undefined}
                />
              )}
            </section>
          )}
        </div>

        <footer className="grid grid-cols-2 gap-2 border-t border-borde p-4">
          {acciones.map((a, i) =>
            acciones.length % 2 === 1 && i === acciones.length - 1 ? (
              <div key={i} className="col-span-2 grid">
                {a}
              </div>
            ) : (
              a
            ),
          )}
        </footer>
      </div>

      {cancelando && (
        <DialogoCancelar
          venta={venta}
          alCerrar={() => setCancelando(false)}
          alCancelar={() => {
            setCancelando(false);
            setAvisarCocina(opcionesComanda(config.ticket).imprimir);
          }}
        />
      )}
      {devolviendo && (
        <DialogoDevolucion venta={venta} previas={devoluciones} alCerrar={() => setDevolviendo(false)} />
      )}
    </Panel>
  );
}
