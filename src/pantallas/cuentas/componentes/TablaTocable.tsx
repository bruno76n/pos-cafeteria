import type { ReactNode } from 'react';
import { clasesBoton } from '@/componentes/Boton';

export interface ColumnaTocable<T> {
  titulo: string;
  celda: (fila: T) => ReactNode;
  alinear?: 'izquierda' | 'derecha';
  /** Ancho de la columna en la cuadrícula (`grid-template-columns`), p. ej. "minmax(8rem, 1fr)". Por omisión "auto". */
  pista?: string;
  /**
   * Clases del encabezado y las celdas de la columna. Por omisión una columna nunca es más angosta que
   * su contenido; con "min-w-0" (o un mínimo como "min-w-24") se encoge cuando no cabe todo y su
   * contenido se recorta con `truncate`. Con "max-lg:hidden" desaparece en pantallas angostas (deja
   * `pista` en "auto" para que su columna no ocupe lugar).
   */
  clase?: string;
}

/**
 * Tabla blanca con el aspecto de `Tabla` (encabezados de 13 px en tono tenue, filas con divisor y
 * cifras a la derecha) en la que **cada fila es un botón**: tocarla en cualquier parte hace la acción
 * principal, que se dibuja al final como botón secundario (`accion`, p. ej. "Abrir"). A la derecha
 * caben acciones propias de la fila (p. ej. "Cobrar"), fuera de ese botón.
 *
 * Para lectores de pantalla es una lista de botones: el nombre de cada uno es el texto de sus
 * celdas, así que cada celda debe entenderse sola (usa `sr-only` para lo que dice el encabezado).
 * Las columnas se alinean con `subgrid`; si aun encogidas no caben, la tabla se desplaza de lado.
 */
export function TablaTocable<T>({
  etiqueta,
  columnas,
  filas,
  clave,
  accion,
  alTocar,
  acciones,
}: {
  etiqueta: string;
  columnas: readonly ColumnaTocable<T>[];
  filas: readonly T[];
  clave: (fila: T) => string;
  /** Texto del botón dibujado al final de la fila (la fila entera hace esa acción). */
  accion: string;
  alTocar: (fila: T) => void;
  /** Botones propios de cada fila, a la derecha. */
  acciones?: (fila: T) => ReactNode;
}) {
  const pistas = [...columnas.map((c) => c.pista ?? 'auto'), 'auto', ...(acciones ? ['auto'] : [])].join(' ');
  const alineacion = (c: ColumnaTocable<T>) => (c.alinear === 'derecha' ? 'text-right' : 'text-left');

  return (
    <div className="overflow-x-auto">
      <div className="grid" style={{ gridTemplateColumns: pistas }}>
        <div
          aria-hidden
          className="col-span-full grid h-10 grid-cols-subgrid items-center border-b border-borde"
        >
          {columnas.map((c, i) => (
            <span
              key={i}
              className={`px-3 text-etiqueta font-bold whitespace-nowrap text-tenue first:pl-4 ${c.clase ?? ''} ${alineacion(c)}`}
            >
              {c.titulo}
            </span>
          ))}
        </div>
        <ul role="list" aria-label={etiqueta} className="col-span-full grid grid-cols-subgrid">
          {filas.map((fila) => (
            <li
              key={clave(fila)}
              className="col-span-full grid grid-cols-subgrid items-center border-b border-divisor last:border-b-0"
            >
              <button
                type="button"
                onClick={() => alTocar(fila)}
                style={{ gridColumn: `span ${columnas.length + 1}` }}
                className={`grid min-h-16 grid-cols-subgrid items-center text-left focus-visible:-outline-offset-4 active:bg-fondo ${acciones ? '' : 'pr-4'}`}
              >
                {columnas.map((c, i) => (
                  <span key={i} className={`px-3 py-2 first:pl-4 ${c.clase ?? ''} ${alineacion(c)}`}>
                    {c.celda(fila)}
                  </span>
                ))}
                <span className={`${clasesBoton('secundario')} ml-1.5 h-13`}>{accion}</span>
              </button>
              {acciones && <div className="flex items-center gap-2 py-1.5 pr-4 pl-2">{acciones(fila)}</div>}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
