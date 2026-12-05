import { Minus, Plus } from 'lucide-react';

const BOTON =
  'grid size-12 place-items-center rounded-[9px] text-tinta transition-transform duration-100 active:scale-[0.96] active:bg-superficie disabled:opacity-40';

/** Cantidad con − y + sobre la pista gris (como el Switch): "Menos", el número y "Más". */
export function SelectorCantidad({
  valor,
  alCambiar,
  min = 1,
}: {
  valor: number;
  alCambiar: (valor: number) => void;
  min?: number;
}) {
  return (
    <div role="group" aria-label="Cantidad" className="flex shrink-0 items-center rounded-boton bg-pista p-1">
      <button
        type="button"
        aria-label="Menos"
        disabled={valor <= min}
        onClick={() => alCambiar(Math.max(min, valor - 1))}
        className={BOTON}
      >
        <Minus aria-hidden size={20} strokeWidth={2.4} />
      </button>
      <output aria-live="polite" className="cifras w-11 text-center text-seccion font-extrabold">
        {valor}
      </output>
      <button type="button" aria-label="Más" onClick={() => alCambiar(valor + 1)} className={BOTON}>
        <Plus aria-hidden size={20} strokeWidth={2.4} />
      </button>
    </div>
  );
}
