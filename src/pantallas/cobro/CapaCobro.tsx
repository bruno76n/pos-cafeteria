import { ArrowLeft, Banknote, CreditCard, Landmark } from 'lucide-react';
import { useId, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Boton } from '@/componentes/Boton';
import { Panel } from '@/componentes/Panel';
import {
  agregarPago,
  cobroCompleto,
  NOMBRE_METODO,
  pendiente as calcularPendiente,
  quitarPago,
  type NuevoPago,
} from '@/dominio/cobro';
import { formatearDinero } from '@/dominio/dinero';
import type { ConfigGeneral, MetodoPago, Pago } from '@/dominio/tipos';
import { AvisoCobro } from './componentes/CuerpoMetodo';
import { SwitchPestanas } from './componentes/SwitchPestanas';
import { PanelEfectivo } from './PanelEfectivo';
import { PanelTarjeta } from './PanelTarjeta';
import { PanelTransferencia } from './PanelTransferencia';

const ICONOS = { efectivo: Banknote, tarjeta: CreditCard, transferencia: Landmark };

/** Pagos ya agregados (con "Quitar") y lo que falta por cobrar. Solo aparece con pagos combinados. */
function ListaPagos({
  pagos,
  porCobrar,
  alQuitar,
}: {
  pagos: Pago[];
  porCobrar: number;
  alQuitar: (m: MetodoPago) => void;
}) {
  return (
    <aside
      aria-label="Pagos"
      className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-borde px-5 py-3"
    >
      <h3 className="text-etiqueta font-bold text-tenue">Pagos</h3>
      <ul className="flex flex-wrap gap-2">
        {pagos.map((p) => (
          <li key={p.metodo} className="flex items-center gap-3 rounded-boton py-1 pr-1 pl-3.5 shadow-anillo">
            <span className="flex flex-col leading-tight">
              <span className="font-bold">
                {NOMBRE_METODO[p.metodo]} <span className="cifras">{formatearDinero(p.monto)}</span>
              </span>
              {p.recibido !== undefined && p.recibido !== p.monto && (
                <span className="cifras text-etiqueta text-secundario">
                  Recibido {formatearDinero(p.recibido)}
                </span>
              )}
              {p.referencia && <span className="text-etiqueta text-secundario">Ref. {p.referencia}</span>}
            </span>
            <Boton
              variante="fantasma"
              tamano="chico"
              aria-label={`Quitar pago con ${NOMBRE_METODO[p.metodo].toLowerCase()}`}
              onClick={() => alQuitar(p.metodo)}
            >
              Quitar
            </Boton>
          </li>
        ))}
      </ul>
      <p className="ml-auto flex items-baseline gap-3">
        <span className="font-bold text-secundario">Pendiente</span>
        <span className="cifras text-[28px] leading-none font-extrabold">{formatearDinero(porCobrar)}</span>
      </p>
    </aside>
  );
}

/**
 * Capa de cobro (ocupa la pantalla). Arriba, "Volver a la venta"; el total a cobrar y el método de
 * pago (Efectivo, Tarjeta, Transferencia) en un Switch; abajo el panel del método. A la derecha, la
 * cuenta en solo lectura si Orden la pasa (`panelCuenta`). La venta se confirma en cuanto un pago
 * deja el pendiente en cero. "Volver a la venta" descarta los pagos agregados.
 */
export function CapaCobro({
  total,
  config,
  alConfirmar,
  alVolver,
  panelCuenta,
}: {
  total: number;
  config: ConfigGeneral;
  /**
   * La cuenta en solo lectura (CuentaPanel sin enviar ni cobrar) que Orden pasa para dibujarla a la
   * derecha del cobro, como en la referencia. Contrato entre los agentes 1 (la pasa) y 2 (la dibuja).
   */
  panelCuenta?: ReactNode;
  /** Registra la venta con estos pagos. */
  alConfirmar: (pagos: Pago[]) => Promise<void>;
  alVolver: () => void;
}) {
  const metodos: MetodoPago[] = [
    'efectivo',
    ...(config.pagos.tarjeta ? (['tarjeta'] as const) : []),
    ...(config.pagos.transferencia ? (['transferencia'] as const) : []),
  ];
  const [pagos, setPagos] = useState<Pago[]>([]);
  const [metodo, setMetodo] = useState<MetodoPago>('efectivo');
  const [error, setError] = useState<string | null>(null);
  const [confirmando, setConfirmando] = useState(false);
  const idPanel = useId();
  const porCobrar = calcularPendiente(total, pagos);

  async function confirmar(conPagos: Pago[]) {
    setConfirmando(true);
    try {
      await alConfirmar(conPagos);
    } catch (e) {
      setError(`No se pudo guardar la venta: ${(e as Error).message}`);
      setConfirmando(false);
    }
  }

  function pagar(nuevo: NuevoPago) {
    const r = agregarPago(total, pagos, nuevo, {
      referenciaTransferenciaObligatoria: config.pagos.referenciaTransferenciaObligatoria,
    });
    if (!r.ok) return setError(r.error);
    setError(null);
    if (cobroCompleto(total, r.pagos)) return void confirmar(r.pagos);
    setPagos(r.pagos);
    const siguiente = metodos.find((m) => !r.pagos.some((p) => p.metodo === m));
    if (siguiente) setMetodo(siguiente);
  }

  const usado = (m: MetodoPago) => pagos.some((p) => p.metodo === m);
  const aviso = error && <AvisoCobro>{error}</AvisoCobro>;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Cobro"
      className="fixed inset-0 z-30 flex flex-col overflow-y-auto bg-fondo"
    >
      <header className="flex h-16 shrink-0 items-center gap-4 border-b border-borde bg-superficie px-4">
        <Boton onClick={alVolver} disabled={confirmando}>
          <ArrowLeft aria-hidden size={20} /> Volver a la venta
        </Boton>
        <h2 className="text-seccion font-extrabold">Cobrar</h2>
      </header>

      <div className="flex min-h-0 flex-1 gap-3 p-4 max-sm:p-2">
        {total === 0 ? (
          <Panel className="flex-1">
            <div className="flex h-full flex-col items-center justify-center gap-6 py-10 text-center">
              <div className="flex flex-col gap-1">
                <p className="text-pantalla font-extrabold">Nada que cobrar</p>
                <p className="text-secundario">El total es $0.00. Confirma para registrar la venta.</p>
              </div>
              <Boton
                variante="dinero"
                tamano="enorme"
                className="min-h-[72px]! min-w-80 text-[18px]"
                disabled={confirmando}
                onClick={() => confirmar([])}
              >
                Confirmar
              </Boton>
              {aviso}
            </div>
          </Panel>
        ) : (
          <Panel sinRelleno className="min-w-0 flex-1">
            <div className="flex h-full flex-col">
              <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-borde px-5 py-4">
                <p className="flex flex-col gap-1">
                  <span className="text-etiqueta font-bold text-tenue">Total a cobrar</span>
                  <span className="cifras text-[40px] leading-none font-extrabold">
                    {formatearDinero(total)}
                  </span>
                </p>
                <SwitchPestanas
                  etiqueta="Métodos de pago"
                  idPanel={idPanel}
                  className="ml-auto w-[min(100%,480px)]"
                  valor={metodo}
                  alCambiar={(m) => {
                    setMetodo(m);
                    setError(null);
                  }}
                  opciones={metodos.map((m) => {
                    const Icono = ICONOS[m];
                    return {
                      valor: m,
                      texto: NOMBRE_METODO[m],
                      icono: <Icono aria-hidden size={20} />,
                      deshabilitada: usado(m),
                    };
                  })}
                />
              </div>
              {pagos.length > 0 && (
                <ListaPagos
                  pagos={pagos}
                  porCobrar={porCobrar}
                  alQuitar={(m) => setPagos(quitarPago(pagos, m))}
                />
              )}
              <div id={idPanel} role="tabpanel" aria-label={NOMBRE_METODO[metodo]} className="min-h-0 flex-1">
                {/* Mientras se guarda la venta, nada del método responde (evita cobrar dos veces). */}
                <fieldset disabled={confirmando} className="h-full min-w-0">
                  {metodo === 'efectivo' && (
                    <PanelEfectivo key={porCobrar} pendiente={porCobrar} alPagar={pagar} aviso={aviso} />
                  )}
                  {metodo === 'tarjeta' && (
                    <PanelTarjeta key={porCobrar} pendiente={porCobrar} alPagar={pagar} aviso={aviso} />
                  )}
                  {metodo === 'transferencia' && (
                    <PanelTransferencia
                      key={porCobrar}
                      pendiente={porCobrar}
                      cuentas={config.pagos.cuentas}
                      referenciaObligatoria={config.pagos.referenciaTransferenciaObligatoria}
                      alPagar={pagar}
                      aviso={aviso}
                    />
                  )}
                </fieldset>
              </div>
            </div>
          </Panel>
        )}
        {panelCuenta && (
          <div className="flex w-[380px] shrink-0 flex-col max-[1100px]:w-[340px] portrait:hidden">
            {panelCuenta}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
