import type { ReactNode } from 'react';

/** Estado vacío dentro de un Panel: título (15/700), una línea en gris y, si hay, la acción. */
export function Vacio({
  titulo,
  children,
  accion,
}: {
  titulo: string;
  children?: ReactNode;
  accion?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-1 px-6 py-14 text-center">
      <p className="font-bold">{titulo}</p>
      {children && <p className="max-w-sm text-secundario">{children}</p>}
      {accion && <div className="mt-4">{accion}</div>}
    </div>
  );
}
