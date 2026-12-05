import { Search } from 'lucide-react';
import { clasesEntrada } from './Campo';

/** Campo de búsqueda compacto (48 px) con lupa; `etiqueta` es su nombre y su texto de ayuda. */
export function CampoBusqueda({
  etiqueta,
  valor,
  alCambiar,
  className = '',
}: {
  etiqueta: string;
  valor: string;
  alCambiar: (valor: string) => void;
  className?: string;
}) {
  return (
    <span className={`relative items-center ${className}`}>
      <Search aria-hidden size={18} className="pointer-events-none absolute left-3.5 text-tenue" />
      <input
        type="search"
        aria-label={etiqueta}
        placeholder={etiqueta}
        autoComplete="off"
        className={`${clasesEntrada} pl-10`}
        value={valor}
        onChange={(e) => alCambiar(e.target.value)}
      />
    </span>
  );
}
