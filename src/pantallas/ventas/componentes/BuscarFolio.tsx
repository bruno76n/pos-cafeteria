import { Search } from 'lucide-react';

/** Búsqueda por folio (parcial: "123" encuentra "A-000123"), con lupa. */
export function BuscarFolio({
  valor,
  alCambiar,
  className = '',
}: {
  valor: string;
  alCambiar: (valor: string) => void;
  className?: string;
}) {
  return (
    <span className={`relative items-center ${className}`}>
      <Search aria-hidden size={18} className="pointer-events-none absolute left-3.5 text-tenue" />
      <input
        type="search"
        aria-label="Buscar folio"
        placeholder="Buscar folio"
        autoComplete="off"
        className="min-h-12 w-full rounded-boton border border-borde bg-superficie pr-3 pl-10 text-tinta placeholder:text-tenue focus:border-tinta focus:ring-2 focus:ring-tinta/15 focus:outline-none"
        value={valor}
        onChange={(e) => alCambiar(e.target.value)}
      />
    </span>
  );
}
