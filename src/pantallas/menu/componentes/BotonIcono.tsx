import type { ButtonHTMLAttributes, ReactNode } from 'react';

/**
 * Botón de solo ícono (44 × 48 px) para renglones: subir, bajar, quitar, eliminar, cerrar. El
 * nombre accesible va en `etiqueta`. `peligro` lo pinta en rojo (eliminar).
 */
export function BotonIcono({
  etiqueta,
  peligro = false,
  className = '',
  children,
  ...props
}: Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label'> & {
  etiqueta: string;
  peligro?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={etiqueta}
      className={`inline-flex h-12 w-11 shrink-0 items-center justify-center rounded-boton transition-transform duration-100 active:scale-[0.96] active:bg-pista disabled:pointer-events-none disabled:opacity-30 ${peligro ? 'text-error active:bg-error/10' : 'text-tinta'} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
