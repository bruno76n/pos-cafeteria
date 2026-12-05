import type { ButtonHTMLAttributes } from 'react';

export type VarianteBoton = 'dinero' | 'oscuro' | 'claro' | 'peligro' | 'fantasma';
type TamanoBoton = 'normal' | 'grande' | 'enorme';

const VARIANTES: Record<VarianteBoton, string> = {
  // Cafeto: solo acciones de dinero y confirmación.
  dinero: 'bg-pantano text-superficie active:bg-pantano-oscuro',
  oscuro: 'bg-tinta text-superficie active:bg-black',
  claro: 'bg-superficie text-tinta border border-borde active:bg-fondo',
  peligro: 'bg-superficie text-error border border-error/40 active:bg-error/10',
  fantasma: 'bg-transparent text-tinta active:bg-borde/60',
};

const TAMANOS: Record<TamanoBoton, string> = {
  normal: 'min-h-12 px-4 text-normal',
  grande: 'min-h-16 px-5 text-producto',
  enorme: 'min-h-18 px-6 text-seccion',
};

export function clasesBoton(variante: VarianteBoton = 'claro', tamano: TamanoBoton = 'normal') {
  return `inline-flex select-none items-center justify-center gap-2 rounded-boton font-semibold transition-transform duration-100 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40 ${VARIANTES[variante]} ${TAMANOS[tamano]}`;
}

interface PropsBoton extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: VarianteBoton;
  tamano?: TamanoBoton;
}

export function Boton({ variante, tamano, className = '', type = 'button', ...props }: PropsBoton) {
  return <button type={type} className={`${clasesBoton(variante, tamano)} ${className}`} {...props} />;
}
