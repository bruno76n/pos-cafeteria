import { formatearDinero, type Centavos } from '@/dominio/dinero';
import { contar, pesosCortos } from '@/dominio/textos';

export interface BarraVista {
  clave: string;
  /** Texto corto bajo la barra ("8:00", "Lun 30"). */
  etiqueta: string;
  /** Texto completo para lectores de pantalla ("Lunes 30 de noviembre"); si falta, la etiqueta. */
  descripcion?: string;
  importe: Centavos;
  ventas: number;
  /** La hora o el día actual: en tinta (las demás en gris). */
  resaltada?: boolean;
}

/** Con más barras que esto se ocultan los montos de arriba y se espacian las etiquetas. */
const MAXIMO_CON_MONTOS = 16;

/**
 * Barras verticales hechas con CSS: monto arriba, etiqueta abajo y la actual resaltada en tinta.
 * Cada barra se lee completa con lector de pantalla ("8:00: $620.00, 6 ventas").
 */
export function Barras({
  etiqueta,
  barras,
  alto = 128,
}: {
  etiqueta: string;
  barras: readonly BarraVista[];
  /** Alto en px de la barra más alta. */
  alto?: number;
}) {
  const maximo = Math.max(1, ...barras.map((b) => b.importe));
  const conMontos = barras.length <= MAXIMO_CON_MONTOS;
  const cada = Math.ceil(barras.length / MAXIMO_CON_MONTOS);
  return (
    <ol
      aria-label={etiqueta}
      className="grid"
      style={{ gridTemplateColumns: `repeat(${barras.length}, minmax(0, 1fr))` }}
    >
      {barras.map((b, i) => (
        <li key={b.clave} className="flex min-w-0 flex-col">
          <span className="sr-only">
            {`${b.descripcion ?? b.etiqueta}: ${formatearDinero(b.importe)}, ${contar(b.ventas, 'venta', 'ventas')}`}
          </span>
          <span
            aria-hidden
            className="flex flex-col items-center justify-end gap-1 border-b border-borde"
            style={{ height: alto + 24 }}
          >
            {conMontos && b.importe > 0 && (
              <span
                className={`cifras text-[12px] leading-none whitespace-nowrap ${b.resaltada ? 'font-extrabold text-tinta' : 'font-semibold text-secundario'}`}
              >
                {pesosCortos(b.importe)}
              </span>
            )}
            <span
              className={`block w-4/5 max-w-14 rounded-t-[5px] ${b.resaltada ? 'bg-tinta' : 'bg-secundario/25'}`}
              style={{ height: b.importe > 0 ? Math.max(3, Math.round((b.importe / maximo) * alto)) : 0 }}
            />
          </span>
          <span
            aria-hidden
            className={`cifras truncate pt-1.5 text-center text-[12px] ${b.resaltada ? 'font-bold text-tinta' : 'text-tenue'}`}
          >
            {i % cada === 0 || b.resaltada ? b.etiqueta : ''}
          </span>
        </li>
      ))}
    </ol>
  );
}
