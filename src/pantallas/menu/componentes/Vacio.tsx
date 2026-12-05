import type { ReactNode } from 'react';

/** Estado vacío dentro de un Panel: título de 15 px en negritas, una línea secundaria y acciones. */
export function Vacio({
  titulo,
  texto,
  children,
}: {
  titulo: string;
  texto?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-1 px-6 py-12 text-center">
      <p className="font-bold">{titulo}</p>
      {texto && <p className="max-w-md text-secundario">{texto}</p>}
      {children && <div className="mt-4 flex flex-wrap justify-center gap-2">{children}</div>}
    </div>
  );
}
