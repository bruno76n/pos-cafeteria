import type { ReactNode } from 'react';

/** Estado vacío dentro de un panel: título de 15 px en negritas y una línea en gris, centrados. */
export function Vacio({
  titulo,
  children,
  className = '',
}: {
  titulo: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex flex-col items-center gap-1 px-6 py-10 text-center ${className}`}>
      <p className="font-bold">{titulo}</p>
      {children && <div className="max-w-md text-secundario">{children}</div>}
    </div>
  );
}
