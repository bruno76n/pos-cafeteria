import { ChevronDown } from 'lucide-react';
import type { SelectHTMLAttributes } from 'react';

/**
 * Lista desplegable compacta para filtros (48 px, radio 12, borde): el `<select>` del sistema, que
 * en la tablet abre su selector nativo. Necesita `aria-label`; la primera opción dice qué filtra.
 */
export function Selector({ className = '', children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className={`relative inline-flex ${className}`}>
      <select
        className="min-h-12 w-full appearance-none rounded-boton border border-borde bg-superficie pr-10 pl-3.5 font-semibold text-tinta focus:border-tinta focus:ring-2 focus:ring-tinta/15 focus:outline-none"
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden
        size={18}
        className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-secundario"
      />
    </span>
  );
}
