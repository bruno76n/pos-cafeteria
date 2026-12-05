import { ArrowRight, Check, ChefHat, CircleAlert, LoaderCircle, Printer } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Boton } from '@/componentes/Boton';
import { BotonCompartir } from '@/componentes/BotonCompartir';
import { TablaCifras } from '@/componentes/TablaCifras';
import type { UltimaVenta } from '@/datos/bd';
import { useConfig, useCuenta, usePedidosDeCuenta, useVenta } from '@/datos/consultas';
import { NOMBRE_METODO } from '@/dominio/cobro';
import { formatearDinero } from '@/dominio/dinero';
import type { Pago } from '@/dominio/tipos';
import {
  datosDeVenta,
  trabajosDeCobro,
  trabajosDeComandas,
  trabajosDePedido,
  type TrabajoImpresion,
} from '@/impresion/comanda';
import { ticketATexto, ticketDeVenta } from '@/impresion/ticket';
import type { FalloImpresion, useImpresora } from '@/impresion/usarImpresora';

type QueSeImprime = 'ticket' | 'comandas';

/** Estado de la última impresión pedida desde esta pantalla. */
interface Impresion {
  estado: 'imprimiendo' | 'listo' | 'error';
  que: QueSeImprime;
  fallo?: FalloImpresion;
}

const TEXTO_ESTADO: Record<QueSeImprime, Record<'imprimiendo' | 'listo', string>> = {
  ticket: { imprimiendo: 'Imprimiendo ticket…', listo: 'Ticket enviado a la impresora' },
  comandas: { imprimiendo: 'Imprimiendo comandas…', listo: 'Comandas enviadas a la impresora' },
};

const resultado = (que: QueSeImprime, fallo: FalloImpresion | null): Impresion =>
  fallo ? { estado: 'error', que, fallo } : { estado: 'listo', que };

/** "Efectivo", "Efectivo y tarjeta"… */
function metodosDePago(pagos: Pago[]): string {
  if (pagos.length === 0) return 'Sin pago';
  return pagos
    .map((p, i) => (i === 0 ? NOMBRE_METODO[p.metodo] : NOMBRE_METODO[p.metodo].toLowerCase()))
    .join(' y ');
}

/**
 * Estado de la última impresión (región viva): imprimiendo, enviado o el error con su ayuda. Vacío
 * mientras no se imprime nada.
 */
function EstadoImpresion({ impresion }: { impresion: Impresion | null }) {
  const error = impresion?.estado === 'error';
  return (
    <div
      role="status"
      className={`flex min-h-16 items-center gap-3 text-producto ${error ? 'rounded-boton bg-error/10 px-4 py-3' : ''}`}
    >
      {error ? (
        <>
          <CircleAlert aria-hidden size={24} className="shrink-0 text-error" />
          <div className="flex flex-col gap-1">
            <p className="font-bold text-error">{impresion.fallo?.mensaje}</p>
            {impresion.fallo?.ayuda && (
              <p className="text-etiqueta text-secundario">{impresion.fallo.ayuda}</p>
            )}
          </div>
        </>
      ) : impresion?.estado === 'imprimiendo' ? (
        <>
          <LoaderCircle aria-hidden size={24} className="shrink-0 animate-spin text-secundario" />
          <p className="font-bold">{TEXTO_ESTADO[impresion.que].imprimiendo}</p>
        </>
      ) : impresion?.estado === 'listo' ? (
        <>
          <Check aria-hidden size={24} strokeWidth={3} className="shrink-0 text-exito" />
          <p className="font-bold text-exito">{TEXTO_ESTADO[impresion.que].listo}</p>
        </>
      ) : null}
    </div>
  );
}

/**
 * Pantalla completa tras cobrar (dirección B): barra blanca con "Cobro listo" y el folio; a la
 * izquierda, en un panel, el cambio enorme con Total, Recibido, Pago y Cuenta; a la derecha, el estado
 * de la impresión, "Imprimir ticket", "Compartir", "Reimprimir comandas" y "Nueva venta" (ningún
 * botón baja de 64 px). Si la tablet imprime sola al cobrar, `alEntrar` trae lo que se imprime al
 * aparecer (una sola vez); el botón reimprime.
 */
export function CobroListo({
  ultima,
  impresora,
  alEntrar,
  alTerminar,
}: {
  ultima: UltimaVenta;
  impresora: ReturnType<typeof useImpresora>;
  /** Trabajos que se mandan al entrar (null si no se imprime solo o si ya se mandaron). */
  alEntrar: TrabajoImpresion[] | null;
  /** "Nueva venta": cierra esta pantalla. */
  alTerminar: () => void;
}) {
  const venta = useVenta(ultima.ventaId);
  const config = useConfig();
  const cuenta = useCuenta(venta?.cuentaId);
  const pedidos = usePedidosDeCuenta(venta?.cuentaId);
  const { imprimirTrabajos, columnas, imprimirAlCobrar } = impresora;
  const [impresion, setImpresion] = useState<Impresion | null>(
    alEntrar ? { estado: 'imprimiendo', que: 'ticket' } : null,
  );
  const impresoAlEntrar = useRef(false);

  useEffect(() => {
    // La guarda evita imprimir dos veces (StrictMode monta los efectos dos veces en desarrollo).
    if (!alEntrar || impresoAlEntrar.current) return;
    impresoAlEntrar.current = true;
    void imprimirTrabajos(alEntrar).then((fallo) => setImpresion(resultado('ticket', fallo)));
  }, [alEntrar, imprimirTrabajos]);

  async function imprimir(que: QueSeImprime, trabajos: TrabajoImpresion[]) {
    setImpresion({ estado: 'imprimiendo', que });
    setImpresion(resultado(que, await imprimirTrabajos(trabajos)));
  }

  const ticket = venta && config ? ticketDeVenta(venta, config, { columnas }) : null;
  // Las comandas ya salieron al enviarse si la tablet imprime sola: entonces es una reimpresión.
  const comandas: TrabajoImpresion[] =
    !venta || !config
      ? []
      : venta.cuentaId
        ? cuenta && pedidos
          ? trabajosDeComandas(cuenta, pedidos, config, columnas, { reimpresion: imprimirAlCobrar })
          : []
        : trabajosDePedido(datosDeVenta(venta), config, columnas, { reimpresion: imprimirAlCobrar });
  const nombreComandas = `${imprimirAlCobrar ? 'Reimprimir' : 'Imprimir'} ${comandas.length === 1 ? 'comanda' : 'comandas'}`;
  const recibido = venta?.pagos.reduce((suma, p) => suma + (p.recibido ?? p.monto), 0) ?? ultima.total;
  const ocupada = impresion?.estado === 'imprimiendo';

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Cobro listo"
      className="fixed inset-0 z-30 flex flex-col overflow-y-auto bg-fondo"
    >
      <header className="flex min-h-16 shrink-0 flex-wrap items-center gap-x-4 gap-y-1 border-b border-borde bg-superficie px-5 py-2">
        <span aria-hidden className="grid size-10 place-items-center rounded-full bg-exito/10 text-exito">
          <Check size={22} strokeWidth={3} />
        </span>
        <h1 className="text-pantalla font-extrabold">Cobro listo</h1>
        <span className="cifras text-producto font-semibold text-secundario">Folio {ultima.folio}</span>
      </header>

      <div className="grid flex-1 gap-3 p-4 landscape:grid-cols-[minmax(0,1fr)_440px] max-sm:p-2">
        <section
          aria-label="Cambio"
          className="flex min-w-0 flex-col justify-center gap-8 rounded-panel bg-superficie px-10 py-8 shadow-anillo max-sm:px-5"
        >
          <div>
            <p className="text-seccion font-bold text-secundario">Cambio</p>
            <p
              className="cifras leading-none font-extrabold tracking-tight"
              // 132 px en tablet; más chico si no cabe (vertical o celular).
              style={{ fontSize: 'clamp(64px, 11vw, 132px)' }}
            >
              {formatearDinero(ultima.cambio)}
            </p>
          </div>
          <TablaCifras
            className="max-w-lg text-producto"
            filas={[
              { etiqueta: 'Total', valor: formatearDinero(venta?.total ?? ultima.total), fuerte: true },
              { etiqueta: 'Recibido', valor: formatearDinero(recibido) },
              { etiqueta: 'Pago', valor: venta ? metodosDePago(venta.pagos) : '' },
              ...(venta?.cuentaNumero
                ? [
                    {
                      etiqueta: 'Cuenta',
                      valor: `${venta.cuentaNumero}${venta.cliente ? ` · ${venta.cliente}` : ''}`,
                    },
                  ]
                : []),
            ]}
          />
        </section>

        <aside
          aria-label="Ticket"
          className="flex flex-col gap-3 rounded-panel bg-superficie p-5 shadow-anillo"
        >
          <EstadoImpresion impresion={impresion} />
          <Boton
            variante="primario"
            className="min-h-[84px]! text-seccion"
            disabled={!ticket || ocupada}
            onClick={() => ticket && void imprimir('ticket', trabajosDeCobro(ticket))}
          >
            <Printer aria-hidden /> Imprimir ticket
          </Boton>
          <div className={`grid gap-3 ${comandas.length > 0 ? 'grid-cols-2' : ''}`}>
            {ticket && venta && (
              <BotonCompartir
                className="min-h-[68px]!"
                titulo={`Ticket ${venta.folio}`}
                texto={ticketATexto(ticket)}
              />
            )}
            {comandas.length > 0 && (
              <Boton
                tamano="grande"
                className="min-h-[68px]!"
                disabled={ocupada}
                onClick={() => void imprimir('comandas', comandas)}
              >
                <ChefHat aria-hidden /> {nombreComandas}
              </Boton>
            )}
          </div>
          <Boton
            tamano="grande"
            className="mt-auto min-h-[76px]! border-2 border-tinta! text-seccion"
            onClick={alTerminar}
          >
            Nueva venta <ArrowRight aria-hidden />
          </Boton>
        </aside>
      </div>
    </div>,
    document.body,
  );
}
