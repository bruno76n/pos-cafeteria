import type { ButtonHTMLAttributes } from 'react';

export type VarianteBoton = 'primario' | 'dinero' | 'secundario' | 'fantasma' | 'peligro';
type TamanoBoton = 'chico' | 'normal' | 'principal' | 'grande' | 'enorme';

const VARIANTES: Record<VarianteBoton, string> = {
  primario: 'bg-tinta text-superficie active:opacity-85',
  // Verde pantano: solo cobrar y confirmar pagos.
  dinero: 'bg-pantano text-white active:bg-pantano-oscuro',
  secundario: 'border border-borde bg-superficie text-tinta active:bg-fondo',
  fantasma: 'bg-transparent text-tinta active:bg-pista',
  peligro: 'border border-borde bg-superficie text-error active:bg-error/10',
};

const TAMANOS: Record<TamanoBoton, string> = {
  chico: 'min-h-11 px-3 text-etiqueta',
  normal: 'min-h-12 px-4 text-normal',
  // 52 px: la acción principal de una pantalla (en la barra de 64 px o al pie de un panel).
  principal: 'min-h-13 px-5 text-normal',
  grande: 'min-h-14 px-5 text-producto',
  enorme: 'min-h-16 px-6 text-producto',
};

export function clasesBoton(variante: VarianteBoton = 'secundario', tamano: TamanoBoton = 'normal') {
  return `inline-flex select-none items-center justify-center gap-2 rounded-boton font-bold transition-transform duration-100 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40 aria-disabled:opacity-40 ${VARIANTES[variante]} ${TAMANOS[tamano]}`;
}

interface PropsBoton extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: VarianteBoton;
  tamano?: TamanoBoton;
}

/** Botón: primario negro, dinero verde pantano, secundario blanco con borde, fantasma y peligro. */
export function Boton({ variante, tamano, className = '', type = 'button', ...props }: PropsBoton) {
  return <button type={type} className={`${clasesBoton(variante, tamano)} ${className}`} {...props} />;
}
