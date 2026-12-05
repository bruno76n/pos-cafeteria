import type { ReactNode } from 'react';

/**
 * Estado vacío dentro de un Panel: título (15 px, negritas), una línea en gris (`children`) y, si
 * hay, acciones centradas debajo.
 */
export function Vacio({
  titulo,
  children,
  acciones,
  className = '',
}: {
  titulo: string;
  children?: ReactNode;
  acciones?: ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex flex-col items-center gap-1 px-6 py-12 text-center ${className}`}>
      <p className="font-bold">{titulo}</p>
      {children && <div className="max-w-md text-secundario">{children}</div>}
      {acciones && <div className="mt-4 flex flex-wrap justify-center gap-2">{acciones}</div>}
    </div>
  );
}
