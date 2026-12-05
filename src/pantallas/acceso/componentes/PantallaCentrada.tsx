import type { ReactNode } from 'react';

/**
 * Pantalla sin marco (antes de entrar): fondo gris y el contenido centrado con el ancho dado. Si
 * no cabe a lo alto (teclado abierto, vertical), se desplaza en lugar de recortarse.
 */
export function PantallaCentrada({
  ancho = 'max-w-[460px]',
  className = '',
  children,
}: {
  ancho?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <main className="flex h-full flex-col items-center overflow-y-auto bg-fondo px-4">
      <div className={`my-auto flex w-full flex-col py-8 ${ancho} ${className}`}>{children}</div>
    </main>
  );
}
