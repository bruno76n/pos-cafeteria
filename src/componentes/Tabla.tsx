import type { KeyboardEvent, ReactNode } from 'react';

export interface ColumnaTabla<T> {
  titulo: ReactNode;
  celda: (fila: T) => ReactNode;
  alinear?: 'izquierda' | 'centro' | 'derecha';
  /** Clases de ancho de la columna (p. ej. "w-32"). */
  ancho?: string;
}

const ALINEAR = { izquierda: 'text-left', centro: 'text-center', derecha: 'text-right' } as const;

/**
 * Tabla blanca con divisores: encabezados de 13 px en tono tenue, filas de 52 px y cifras a la
 * derecha. Con `alElegir`, las filas se tocan (y se eligen con Enter); la elegida va en gris.
 */
export function Tabla<T>({
  etiqueta,
  columnas,
  filas,
  clave,
  alElegir,
  elegida,
  vacio,
  className = '',
}: {
  etiqueta: string;
  columnas: readonly ColumnaTabla<T>[];
  filas: readonly T[];
  clave: (fila: T) => string;
  alElegir?: (fila: T) => void;
  /** Clave de la fila elegida. */
  elegida?: string | null;
  /** Texto cuando no hay filas. */
  vacio?: ReactNode;
  className?: string;
}) {
  const teclado = (fila: T) => (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      alElegir?.(fila);
    }
  };
  return (
    <div className={`overflow-x-auto ${className}`}>
      <table aria-label={etiqueta} className="w-full border-collapse">
        <thead>
          <tr>
            {columnas.map((c, i) => (
              <th
                key={i}
                scope="col"
                className={`h-10 border-b border-borde px-4 text-etiqueta font-bold whitespace-nowrap text-tenue ${ALINEAR[c.alinear ?? 'izquierda']} ${c.ancho ?? ''}`}
              >
                {c.titulo}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filas.map((f) => {
            const id = clave(f);
            const esElegida = elegida === id;
            return (
              <tr
                key={id}
                aria-selected={alElegir ? esElegida : undefined}
                tabIndex={alElegir ? 0 : undefined}
                onClick={alElegir ? () => alElegir(f) : undefined}
                onKeyDown={alElegir ? teclado(f) : undefined}
                className={`h-[52px] border-b border-divisor last:border-b-0 ${alElegir ? 'cursor-pointer active:bg-fondo' : ''} ${esElegida ? 'bg-fondo' : ''}`}
              >
                {columnas.map((c, i) => (
                  <td
                    key={i}
                    className={`px-4 py-2 ${ALINEAR[c.alinear ?? 'izquierda']} ${c.alinear === 'derecha' ? 'cifras' : ''}`}
                  >
                    {c.celda(f)}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
      {filas.length === 0 && vacio && <p className="px-4 py-10 text-center text-secundario">{vacio}</p>}
    </div>
  );
}
