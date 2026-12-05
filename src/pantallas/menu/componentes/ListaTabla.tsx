import type { CSSProperties, ReactNode } from 'react';

export interface ColumnaLista<T> {
  /** Encabezado visible (cada renglón ya dice lo suyo a los lectores de pantalla). */
  titulo?: ReactNode;
  celda: (fila: T, indice: number) => ReactNode;
  /** Pista de la cuadrícula: "minmax(0,1fr)", "120px", "auto"… */
  ancho: string;
  alinear?: 'izquierda' | 'centro' | 'derecha';
  /** Controles (interruptores, botones): quedan encima del enlace que cubre el renglón. */
  control?: boolean;
}

const ALINEAR = {
  izquierda: 'text-left justify-self-stretch',
  centro: 'text-center justify-self-center',
  derecha: 'text-right justify-self-end',
} as const;

/**
 * Lista con el aspecto de la Tabla compartida (encabezados de 13 px en tono tenue, renglones de
 * 52 px con divisor y cifras a la derecha) pero con semántica de lista (`ul`/`li`). Si un renglón
 * lleva un enlace o botón que lo cubre (`after:absolute after:inset-0`), todo el renglón se toca
 * y las columnas `control` quedan por encima. Se desplaza a lo ancho dentro de su caja.
 */
export function ListaTabla<T>({
  etiqueta,
  columnas,
  filas,
  clave,
  elegida,
  vacio,
  anchoMinimo = 640,
}: {
  etiqueta: string;
  columnas: readonly ColumnaLista<T>[];
  filas: readonly T[];
  clave: (fila: T) => string;
  /** Clave del renglón elegido (fondo gris). */
  elegida?: string | null;
  /** Lo que se muestra si no hay renglones. */
  vacio?: ReactNode;
  anchoMinimo?: number;
}) {
  if (filas.length === 0) return <>{vacio}</>;
  const plantilla: CSSProperties = { gridTemplateColumns: columnas.map((c) => c.ancho).join(' ') };
  return (
    <div className="overflow-x-auto">
      <div style={{ minWidth: anchoMinimo }}>
        <div
          aria-hidden
          style={plantilla}
          className="grid h-10 items-center gap-x-3 border-b border-borde px-5 text-etiqueta font-bold whitespace-nowrap text-tenue"
        >
          {columnas.map((c, i) => (
            <span key={i} className={ALINEAR[c.alinear ?? 'izquierda']}>
              {c.titulo}
            </span>
          ))}
        </div>
        <ul aria-label={etiqueta}>
          {filas.map((f, i) => {
            const id = clave(f);
            return (
              <li
                key={id}
                style={plantilla}
                className={`relative grid min-h-[52px] items-center gap-x-3 border-b border-divisor px-5 py-1 last:border-b-0 has-[[data-cubre]:active]:bg-fondo ${elegida === id ? 'bg-fondo' : ''}`}
              >
                {columnas.map((c, j) => (
                  <div
                    key={j}
                    className={`min-w-0 ${ALINEAR[c.alinear ?? 'izquierda']} ${c.alinear === 'derecha' ? 'cifras' : ''} ${c.control ? 'relative z-10' : ''}`}
                  >
                    {c.celda(f, i)}
                  </div>
                ))}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

/** Clases del enlace o botón que cubre todo el renglón (marca `data-cubre`). */
export const CUBRE_RENGLON =
  "text-left after:absolute after:inset-0 after:content-[''] focus-visible:outline-offset-4";
