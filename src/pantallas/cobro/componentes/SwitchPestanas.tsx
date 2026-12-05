import { useRef, type KeyboardEvent, type ReactNode } from 'react';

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
 * conocen como pestañas.
 *
 * Candidato a compartido: el Switch de `src/componentes/` usa botones con `aria-pressed`.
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
    <div
      role="tablist"
      aria-label={etiqueta}
      onKeyDown={teclado}
      className={`flex max-w-full gap-0.5 overflow-x-auto rounded-boton bg-pista p-1 ${className}`}
    >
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
              elegida ? 'bg-superficie text-tinta shadow-elegido' : 'text-secundario active:bg-superficie/60'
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
