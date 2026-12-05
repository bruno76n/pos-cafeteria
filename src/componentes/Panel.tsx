import type { ReactNode } from 'react';

/** Panel blanco flotante (radio 18 y anillo de borde) sobre el fondo gris. Título y acciones opcionales. */
export function Panel({
  titulo,
  detalle,
  acciones,
  etiqueta,
  sinRelleno = false,
  className = '',
  children,
}: {
  titulo?: ReactNode;
  detalle?: ReactNode;
  acciones?: ReactNode;
  /** Nombre accesible si no hay título visible. */
  etiqueta?: string;
  /** Sin el relleno de 20 px (para tablas y listas que llegan al borde). */
  sinRelleno?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <section
      aria-label={etiqueta}
      className={`flex min-h-0 flex-col overflow-hidden rounded-panel bg-superficie shadow-anillo ${className}`}
    >
      {(titulo || acciones) && (
        <header className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-borde px-5 py-3.5">
          {titulo && <h2 className="text-producto font-extrabold">{titulo}</h2>}
          {detalle && <p className="text-etiqueta text-secundario">{detalle}</p>}
          {acciones && <div className="ml-auto flex flex-wrap items-center gap-2">{acciones}</div>}
        </header>
      )}
      <div className={`min-h-0 flex-1 ${sinRelleno ? '' : 'p-5'}`}>{children}</div>
    </section>
  );
}
