import { Check, Printer } from 'lucide-react';
import type { ReactNode } from 'react';
import { formatearDinero } from '@/dominio/dinero';
import { Boton } from './Boton';
import { Switch } from './Switch';

/** Dinero con signo menos tipográfico (−$4.50) para descuentos y anulaciones. */
const dinero = (v: number) => (v < 0 ? `−${formatearDinero(-v)}` : formatearDinero(v));

export interface LineaCuenta {
  id: string;
  cantidad: number;
  nombre: string;
  /** Tamaño, ingredientes y opciones en una línea. */
  detalle?: string | null;
  nota?: string | null;
  /** Centavos. */
  importe: number;
}

export interface ComandaCuenta {
  id: string;
  /** "Comanda 1 · enviada 8:42". */
  titulo: string;
  lineas: LineaCuenta[];
  /** Acción de la comanda (Reimprimir). */
  accion?: { texto: string; etiqueta?: string; alTocar: () => void; deshabilitado?: boolean };
  /** Contenido extra por línea enviada (p. ej. "Anular"). */
  accionLinea?: (linea: LineaCuenta) => ReactNode;
}

export type TipoOrden = 'aqui' | 'llevar';

export interface PropsCuentaPanel {
  /** "Cuenta 7" o "Venta actual". */
  titulo: string;
  nombre?: string | null;
  /** "Abierta 8:40 por Ana · 12 min". */
  detalle?: ReactNode;
  /** Botones del encabezado (p. ej. acciones de la cuenta). */
  acciones?: ReactNode;
  /** Para aquí / Para llevar. */
  tipo?: { valor: TipoOrden; alCambiar: (tipo: TipoOrden) => void };
  /** Debajo del encabezado (p. ej. el campo del nombre). */
  extraEncabezado?: ReactNode;
  comandas: ComandaCuenta[];
  porEnviar: LineaCuenta[];
  /** Con esto las líneas por enviar se tocan para editarlas. */
  alTocarLinea?: (id: string) => void;
  lineaElegida?: string | null;
  /** Controles de la línea elegida (arriba de los totales). */
  edicion?: ReactNode;
  /** Mensajes de error o de impresión. */
  aviso?: ReactNode;
  /** Renglones antes del total (Subtotal, Descuento, IVA). Centavos. */
  totales?: { etiqueta: string; valor: number }[];
  total: number;
  /** Botones junto a "Enviar a cocina" (Descuento, etc.). */
  accionesPie?: ReactNode;
  alImprimir?: () => void;
  enviar?: { cantidad: number; alTocar: () => void; ocupado?: boolean };
  cobrar?: { alTocar: () => void; deshabilitado?: boolean };
  /** Lo que se ve sin productos. */
  vacio?: ReactNode;
  /** Nombre accesible del panel. */
  etiqueta?: string;
  className?: string;
}

function Linea({ linea, enviada, accion }: { linea: LineaCuenta; enviada: boolean; accion?: ReactNode }) {
  return (
    <>
      <span className="cifras font-bold">{linea.cantidad}</span>
      <span className={enviada ? '' : 'font-bold'}>{linea.nombre}</span>
      <span className={`cifras text-right whitespace-nowrap ${enviada ? '' : 'font-bold'}`}>
        {dinero(linea.importe)}
      </span>
      {linea.detalle && (
        <span className="col-span-2 col-start-2 text-etiqueta text-tenue">{linea.detalle}</span>
      )}
      {linea.nota && (
        <span className="col-span-2 col-start-2 text-etiqueta font-bold text-aviso">Nota: {linea.nota}</span>
      )}
      {accion && <span className="col-span-2 col-start-2 mt-1 flex gap-2">{accion}</span>}
    </>
  );
}

const FILA = 'grid w-full grid-cols-[24px_1fr_auto] gap-x-1.5 py-2.5 text-left text-[14.5px]';

/**
 * La cuenta como panel blanco flotante: encabezado (título, nombre, Para aquí / Para llevar),
 * comandas enviadas, lo que falta por enviar (con borde), totales, "Enviar a cocina" y "Cobrar" en
 * verde pantano. Solo dibuja: todo llega por props.
 */
export function CuentaPanel({
  titulo,
  nombre,
  detalle,
  acciones,
  tipo,
  extraEncabezado,
  comandas,
  porEnviar,
  alTocarLinea,
  lineaElegida,
  edicion,
  aviso,
  totales = [],
  total,
  accionesPie,
  alImprimir,
  enviar,
  cobrar,
  vacio,
  etiqueta,
  className = '',
}: PropsCuentaPanel) {
  const piezasPorEnviar = porEnviar.reduce((n, l) => n + l.cantidad, 0);
  const sinNada = comandas.length === 0 && porEnviar.length === 0;
  return (
    <aside
      aria-label={etiqueta ?? titulo}
      className={`flex min-h-0 flex-col overflow-hidden rounded-panel bg-superficie shadow-anillo ${className}`}
    >
      <header className="flex flex-col gap-2.5 border-b border-borde px-5 pt-4 pb-3">
        <div className="flex min-h-11 items-center gap-2">
          <h2 className="truncate text-seccion font-extrabold">{titulo}</h2>
          {nombre && <span className="truncate font-semibold text-secundario">{nombre}</span>}
          {acciones && <div className="ml-auto flex shrink-0 gap-2">{acciones}</div>}
        </div>
        {detalle && <p className="-mt-2 text-etiqueta text-tenue">{detalle}</p>}
        {tipo && (
          <Switch
            etiqueta="Tipo de orden"
            ancho
            opciones={[
              { valor: 'aqui', texto: 'Para aquí' },
              { valor: 'llevar', texto: 'Para llevar' },
            ]}
            valor={tipo.valor}
            alCambiar={tipo.alCambiar}
          />
        )}
        {extraEncabezado}
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-3">
        {comandas.map((c) => (
          <section key={c.id} aria-label={c.titulo}>
            <div className="flex min-h-11 items-center gap-1.5 pt-2 text-etiqueta font-bold text-tenue">
              <Check aria-hidden size={14} strokeWidth={2.6} className="text-exito" />
              {c.titulo}
              {c.accion && (
                <button
                  type="button"
                  aria-label={c.accion.etiqueta}
                  disabled={c.accion.deshabilitado}
                  onClick={c.accion.alTocar}
                  className="-mr-2 ml-auto min-h-11 px-2 font-bold text-tinta underline underline-offset-4 disabled:opacity-40"
                >
                  {c.accion.texto}
                </button>
              )}
            </div>
            <ul>
              {c.lineas.map((l) => (
                <li key={l.id} className={`${FILA} border-b border-divisor text-secundario`}>
                  <Linea linea={l} enviada accion={c.accionLinea?.(l)} />
                </li>
              ))}
            </ul>
          </section>
        ))}

        {porEnviar.length > 0 && (
          <section aria-label="Por enviar">
            <div className="flex min-h-11 items-center pt-2 text-etiqueta font-bold text-tenue">
              Por enviar · {piezasPorEnviar}
            </div>
            <ul className="overflow-hidden rounded-boton border border-borde">
              {porEnviar.map((l) => (
                <li key={l.id} className="border-b border-divisor last:border-b-0">
                  {alTocarLinea ? (
                    <button
                      type="button"
                      aria-pressed={lineaElegida === l.id}
                      onClick={() => alTocarLinea(l.id)}
                      className={`${FILA} px-3 active:bg-fondo ${lineaElegida === l.id ? 'bg-fondo' : ''}`}
                    >
                      <Linea linea={l} enviada={false} />
                    </button>
                  ) : (
                    <div className={`${FILA} px-3`}>
                      <Linea linea={l} enviada={false} />
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        {sinNada && vacio && <div className="py-10 text-center text-secundario">{vacio}</div>}
      </div>

      <footer className="flex flex-col gap-2 border-t border-borde px-5 pt-3 pb-4">
        {edicion}
        {aviso}
        {totales.map((t) => (
          <div key={t.etiqueta} className="flex justify-between text-etiqueta text-secundario">
            <span>{t.etiqueta}</span>
            <span className="cifras">{dinero(t.valor)}</span>
          </div>
        ))}
        <div className="flex items-baseline justify-between font-bold">
          <span>Total</span>
          <b className="cifras text-[28px] font-extrabold">{formatearDinero(total)}</b>
        </div>
        {(alImprimir || enviar || accionesPie) && (
          <div className="flex gap-2">
            {alImprimir && (
              <Boton tamano="grande" aria-label="Imprimir cuenta" className="w-14 px-0" onClick={alImprimir}>
                <Printer aria-hidden size={20} />
              </Boton>
            )}
            {accionesPie}
            {enviar && (
              <Boton
                tamano="grande"
                className="flex-1"
                disabled={enviar.cantidad === 0 || enviar.ocupado}
                onClick={enviar.alTocar}
              >
                {enviar.cantidad > 0 ? `Enviar a cocina · ${enviar.cantidad}` : 'Todo en cocina'}
              </Boton>
            )}
          </div>
        )}
        {cobrar && (
          <button
            type="button"
            disabled={cobrar.deshabilitado}
            onClick={cobrar.alTocar}
            className="flex min-h-[58px] items-center justify-between rounded-[14px] bg-pantano px-[18px] text-[16px] font-extrabold text-white transition-transform duration-100 active:scale-[0.98] active:bg-pantano-oscuro disabled:opacity-40"
          >
            <span>Cobrar</span>
            <span className="cifras">{formatearDinero(total)}</span>
          </button>
        )}
      </footer>
    </aside>
  );
}
