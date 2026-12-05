import { Ellipsis } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';

export interface AccionMenu {
  texto: string;
  icono?: ReactNode;
  peligro?: boolean;
  deshabilitada?: boolean;
  alTocar: () => void;
}

/**
 * Botón con un menú de acciones debajo, alineado a la derecha. Al abrir, el foco va a la primera
 * acción; se cierra al elegir, con Escape (el foco vuelve al botón) o tocando fuera.
 */
export function MenuDesplegable({
  etiqueta,
  disparador,
  claseDisparador,
  encabezado,
  acciones,
}: {
  /** Nombre del botón y del menú; sin él, el botón se nombra por su contenido. */
  etiqueta?: string;
  disparador: ReactNode;
  claseDisparador: (abierto: boolean) => string;
  /** Una línea gris arriba de las acciones (p. ej. "Ana · Cajero"). */
  encabezado?: ReactNode;
  acciones: AccionMenu[];
}) {
  const [abierto, setAbierto] = useState(false);
  const boton = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!abierto) return;
    menu.current?.querySelector<HTMLElement>('[role="menuitem"]:not(:disabled)')?.focus();
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setAbierto(false);
      boton.current?.focus();
    };
    window.addEventListener('keydown', alTeclear);
    return () => window.removeEventListener('keydown', alTeclear);
  }, [abierto]);

  return (
    <div className="relative">
      <button
        ref={boton}
        type="button"
        aria-label={etiqueta}
        aria-haspopup="menu"
        aria-expanded={abierto}
        onClick={() => setAbierto((a) => !a)}
        className={claseDisparador(abierto)}
      >
        {disparador}
      </button>
      {abierto && (
        <>
          <div className="fixed inset-0 z-30" onPointerDown={() => setAbierto(false)} />
          <div
            ref={menu}
            role="menu"
            aria-label={etiqueta}
            className="absolute top-full right-0 z-40 mt-1.5 flex w-max min-w-56 flex-col overflow-hidden rounded-boton bg-superficie py-1 text-tinta shadow-[0_0_0_1px_var(--color-borde),0_12px_32px_#0000001f]"
          >
            {encabezado && (
              <p className="-mt-1 mb-1 border-b border-borde px-4 py-3 text-etiqueta text-secundario">
                {encabezado}
              </p>
            )}
            {acciones.map((a) => (
              <button
                key={a.texto}
                type="button"
                role="menuitem"
                disabled={a.deshabilitada}
                onClick={() => {
                  setAbierto(false);
                  a.alTocar();
                }}
                className={`flex min-h-12 w-full items-center gap-3 px-4 text-left font-semibold whitespace-nowrap active:bg-fondo disabled:opacity-40 ${a.peligro ? 'text-error' : ''}`}
              >
                {a.icono}
                {a.texto}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/** Botón "⋯" (44 px) con acciones poco frecuentes (p. ej. Vaciar y Cancelar cuenta en Orden). */
export function MenuAcciones({ etiqueta, acciones }: { etiqueta: string; acciones: AccionMenu[] }) {
  return (
    <MenuDesplegable
      etiqueta={etiqueta}
      acciones={acciones}
      disparador={<Ellipsis aria-hidden size={20} strokeWidth={2.4} />}
      claseDisparador={(abierto) =>
        `grid size-11 place-items-center rounded-boton text-tinta shadow-anillo active:bg-fondo ${abierto ? 'bg-pista' : 'bg-superficie'}`
      }
    />
  );
}
