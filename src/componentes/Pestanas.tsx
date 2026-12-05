import { NavLink } from 'react-router';

export interface Pestana {
  a: string;
  texto: string;
  /** Solo activa con la ruta exacta. */
  exacta?: boolean;
}

/** Subsecciones como pestañas arriba del contenido. */
export function Pestanas({ pestanas }: { pestanas: Pestana[] }) {
  return (
    <nav aria-label="Subsecciones" className="flex shrink-0 gap-1 overflow-x-auto border-b border-borde px-4">
      {pestanas.map((p) => (
        <NavLink
          key={p.a}
          to={p.a}
          end={p.exacta}
          className={({ isActive }) =>
            `flex min-h-12 shrink-0 items-center border-b-3 px-4 font-semibold ${
              isActive ? 'border-tinta text-tinta' : 'border-transparent text-secundario'
            }`
          }
        >
          {p.texto}
        </NavLink>
      ))}
    </nav>
  );
}
