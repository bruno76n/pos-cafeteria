import { useRef, type KeyboardEvent, type ReactNode } from 'react';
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

export interface PestanaSwitch<T extends string> {
  valor: T;
  texto: ReactNode;
  icono?: ReactNode;
  deshabilitada?: boolean;
}

/**
 * El Switch segmentado de la dirección B (pista gris, la elegida en blanco) con semántica de
 * pestañas: `tablist` y `tab` con `aria-selected`, flechas para moverse y cada pestaña ligada a su
 * panel (`idPanel`). Para los métodos de pago del cobro, que las pruebas y los lectores de pantalla
 * conocen como pestañas. (El Switch de arriba usa botones con `aria-pressed`.)
 */
export function SwitchPestanas<T extends string>({
  etiqueta,
  opciones,
  valor,
  alCambiar,
  idPanel,
  className = '',
}: {
  etiqueta: string;
  opciones: readonly PestanaSwitch<T>[];
  valor: T;
  alCambiar: (valor: T) => void;
  /** Id del `tabpanel` que muestra la pestaña elegida. */
  idPanel?: string;
  className?: string;
}) {
  const botones = useRef(new Map<T, HTMLButtonElement>());
  const activas = opciones.filter((o) => !o.deshabilitada);

  function teclado(e: KeyboardEvent) {
    const paso = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    const extremo = { Home: activas[0], End: activas.at(-1) }[e.key];
    if (paso === undefined && !extremo) return;
    e.preventDefault();
    const i = activas.findIndex((o) => o.valor === valor);
    const destino = extremo ?? activas[(i + (paso ?? 0) + activas.length) % activas.length];
    if (!destino) return;
    alCambiar(destino.valor);
    botones.current.get(destino.valor)?.focus();
  }

  return (
    <div role="tablist" aria-label={etiqueta} onKeyDown={teclado} className={`${PISTA} flex ${className}`}>
      {opciones.map((o) => {
        const elegida = o.valor === valor;
        return (
          <button
            key={o.valor}
            ref={(b) => {
              if (b) botones.current.set(o.valor, b);
              else botones.current.delete(o.valor);
            }}
            type="button"
            role="tab"
            aria-selected={elegida}
            aria-controls={elegida ? idPanel : undefined}
            tabIndex={elegida ? 0 : -1}
            disabled={o.deshabilitada}
            onClick={() => alCambiar(o.valor)}
            className={`flex min-h-12 flex-1 shrink-0 items-center justify-center gap-2 rounded-[9px] px-4 text-producto font-bold whitespace-nowrap transition-colors disabled:opacity-40 ${
              elegida ? ELEGIDA : OTRA
            }`}
          >
            {o.icono}
            {o.texto}
          </button>
        );
      })}
    </div>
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
