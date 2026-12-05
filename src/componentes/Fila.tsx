import type { ReactNode } from 'react';

/** Renglón de formulario o de datos: etiqueta (y descripción) a la izquierda, valor o control a la derecha. */
export function Fila({
  etiqueta,
  descripcion,
  children,
  className = '',
}: {
  etiqueta: ReactNode;
  descripcion?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`flex min-h-[52px] items-center justify-between gap-4 border-b border-divisor py-2 last:border-b-0 ${className}`}
    >
      <div className="flex min-w-0 flex-col">
        <span className="font-semibold">{etiqueta}</span>
        {descripcion && <span className="text-etiqueta text-secundario">{descripcion}</span>}
      </div>
      {children !== undefined && <div className="cifras flex shrink-0 items-center gap-2">{children}</div>}
    </div>
  );
}
