import { ChevronDown, ChevronUp } from 'lucide-react';
import { BotonIcono } from './BotonIcono';

/** Subir y bajar un elemento de una lista ordenada ("Subir Latte", "Bajar Latte"). */
export function BotonesOrden({
  nombre,
  primero,
  ultimo,
  alMover,
}: {
  /** Lo que se mueve, como se lee después del verbo: "Latte", "el tamaño 2". */
  nombre: string;
  primero: boolean;
  ultimo: boolean;
  alMover: (delta: -1 | 1) => void;
}) {
  return (
    <div className="flex items-center">
      <BotonIcono etiqueta={`Subir ${nombre}`} disabled={primero} onClick={() => alMover(-1)}>
        <ChevronUp aria-hidden size={24} strokeWidth={2.2} />
      </BotonIcono>
      <BotonIcono etiqueta={`Bajar ${nombre}`} disabled={ultimo} onClick={() => alMover(1)}>
        <ChevronDown aria-hidden size={24} strokeWidth={2.2} />
      </BotonIcono>
    </div>
  );
}
