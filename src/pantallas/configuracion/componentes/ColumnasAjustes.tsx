import type { ReactNode } from 'react';

/**
 * Formulario de hasta 640 px a la izquierda y, si hay, una columna derecha (vista previa del
 * ticket, otras tablets) del ancho de su contenido. En vertical se apilan.
 */
export function ColumnasAjustes({ children, lateral }: { children: ReactNode; lateral?: ReactNode }) {
  return (
    <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,640px)_auto] lg:justify-start">
      <div className="flex min-w-0 flex-col gap-3">{children}</div>
      {lateral && <div className="flex min-w-0 flex-col gap-3">{lateral}</div>}
    </div>
  );
}
