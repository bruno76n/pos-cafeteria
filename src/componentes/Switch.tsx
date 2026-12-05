import type { ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router';

export interface OpcionSwitch<T extends string> {
  valor: T;
  texto: ReactNode;
  /** Nombre accesible si el texto no basta (p. ej. solo un ícono). */
  etiqueta?: string;
}

const PISTA = 'inline-flex max-w-full gap-0.5 overflow-x-auto rounded-boton bg-pista p-1';
const OPCION =
  'flex min-h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[9px] px-4 font-semibold transition-colors';
const ELEGIDA = 'bg-superficie text-tinta shadow-elegido';
const OTRA = 'text-secundario active:bg-superficie/60';

/** Switch segmentado: pista gris con la opción elegida en blanco. Una sola opción a la vez. */
export function Switch<T extends string>({
  etiqueta,
  etiquetaVisible = false,
  opciones,
  valor,
  alCambiar,
  ancho = false,
  className = '',
}: {
  etiqueta: string;
  /** Muestra la etiqueta arriba del switch (en formularios). */
  etiquetaVisible?: boolean;
  opciones: readonly OpcionSwitch<T>[];
  valor: T;
  alCambiar: (valor: T) => void;
  /** Ocupa todo el ancho, con las opciones repartidas. */
  ancho?: boolean;
  className?: string;
}) {
  const pista = (
    <div
      role="group"
      aria-label={etiquetaVisible ? undefined : etiqueta}
      className={`${PISTA} ${ancho ? 'flex w-full' : ''} ${etiquetaVisible ? '' : className}`}
    >
      {opciones.map((o) => (
        <button
          key={o.valor}
          type="button"
          aria-pressed={o.valor === valor}
          aria-label={o.etiqueta}
          onClick={() => alCambiar(o.valor)}
          className={`${OPCION} ${ancho ? 'flex-1' : ''} ${o.valor === valor ? ELEGIDA : OTRA}`}
        >
          {o.texto}
        </button>
      ))}
    </div>
  );
  if (!etiquetaVisible) return pista;
  return (
    <fieldset className={`flex flex-col gap-1.5 ${className}`}>
      <legend className="mb-1.5 text-etiqueta font-bold text-secundario">{etiqueta}</legend>
      {pista}
    </fieldset>
  );
}

export interface EnlaceSwitch {
  a: string;
  texto: string;
  /** Solo elegido con la ruta exacta. */
  exacta?: boolean;
  /** Cuándo está elegido, si no basta la ruta (p. ej. Historial también en `/ventas/:id`). */
  activa?: (ruta: string) => boolean;
}

/** El mismo switch para subsecciones con ruta (Ventas › Devoluciones, Menú › Grupos…). */
export function SwitchRutas({
  etiqueta,
  enlaces,
  className = '',
}: {
  etiqueta: string;
  enlaces: readonly EnlaceSwitch[];
  className?: string;
}) {
  const { pathname } = useLocation();
  return (
    <nav aria-label={etiqueta} className={`${PISTA} ${className}`}>
      {enlaces.map((e) => {
        if (e.activa) {
          const activa = e.activa(pathname);
          return (
            <Link
              key={e.a}
              to={e.a}
              aria-current={activa ? 'page' : undefined}
              className={`${OPCION} ${activa ? ELEGIDA : OTRA}`}
            >
              {e.texto}
            </Link>
          );
        }
        return (
          <NavLink
            key={e.a}
            to={e.a}
            end={e.exacta}
            className={({ isActive }) => `${OPCION} ${isActive ? ELEGIDA : OTRA}`}
          >
            {e.texto}
          </NavLink>
        );
      })}
    </nav>
  );
}
