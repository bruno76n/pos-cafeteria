import { ChefHat, Printer } from 'lucide-react';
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
import { ticketATexto } from '@/impresion/ticket';
import { ticketDeVenta } from '@/impresion/ticketVenta';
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
 * Pantalla completa tras cobrar: el cambio en grande y, a la derecha, el estado de la impresión,
 * "Imprimir ticket", "Compartir", "Reimprimir comandas" y "Nueva venta". Si la tablet imprime
 * sola al cobrar, `alEntrar` trae lo que se imprime al aparecer (una sola vez); el botón reimprime.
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
      className="fixed inset-0 z-30 flex flex-col overflow-y-auto bg-papel"
    >
      <header className="flex flex-wrap items-baseline gap-x-6 gap-y-1 bg-black px-6 py-4 text-white">
        <h1 className="text-pantalla font-bold">Cobro listo</h1>
        <span className="cifras text-seccion">Folio {ultima.folio}</span>
        {venta?.cuentaNumero && (
          <span className="text-seccion text-white/80">
            Cuenta {venta.cuentaNumero}
            {venta.cliente ? ` · ${venta.cliente}` : ''}
          </span>
        )}
      </header>

      <div className="grid flex-1 gap-6 p-6 landscape:grid-cols-[minmax(0,1fr)_440px] max-sm:p-4">
        <section aria-label="Cambio" className="flex min-w-0 flex-col justify-center gap-6">
          <div>
            <p className="text-seccion text-grafito-suave">Cambio</p>
            <p
              className="cifras leading-none font-extrabold"
              // 132 px en tablet; más chico si no cabe (vertical o celular).
              style={{ fontSize: 'clamp(64px, 11vw, 132px)' }}
            >
              {formatearDinero(ultima.cambio)}
            </p>
          </div>
          <TablaCifras
            className="max-w-md text-producto"
            filas={[
              { etiqueta: 'Total', valor: formatearDinero(venta?.total ?? ultima.total), fuerte: true },
              { etiqueta: 'Recibido', valor: formatearDinero(recibido) },
              { etiqueta: 'Pago', valor: venta ? metodosDePago(venta.pagos) : '' },
            ]}
          />
        </section>

        <aside aria-label="Ticket" className="flex flex-col gap-3">
          <div role="status" className="flex min-h-16 flex-col justify-center text-producto">
            {impresion?.estado === 'error' ? (
              <>
                <p className="font-semibold text-faltante">{impresion.fallo?.mensaje}</p>
                {impresion.fallo?.ayuda && (
                  <p className="text-etiqueta text-grafito-suave">{impresion.fallo.ayuda}</p>
                )}
              </>
            ) : (
              impresion && <p className="font-semibold">{TEXTO_ESTADO[impresion.que][impresion.estado]}</p>
            )}
          </div>
          <Boton
            variante="oscuro"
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
            className="mt-auto min-h-[76px]! border-2 border-grafito! text-seccion"
            onClick={alTerminar}
          >
            Nueva venta
          </Boton>
        </aside>
      </div>
    </div>,
    document.body,
  );
}
