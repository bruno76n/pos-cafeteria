import { Minus, Plus, Receipt, type LucideIcon } from 'lucide-react';
import { Boton } from '@/componentes/Boton';
import type { Movimiento } from '@/dominio/tipos';
import { NOMBRE_TIPO } from './TablaMovimientos';

const ICONOS: Record<Movimiento['tipo'], LucideIcon> = { entrada: Plus, retiro: Minus, gasto: Receipt };

/**
 * Entrada, Retiro y Gasto para la barra superior. Se leen "Registrar entrada"…; en pantallas
 * angostas (vertical) queda solo el ícono.
 */
export function BotonesMovimiento({ alElegir }: { alElegir: (tipo: Movimiento['tipo']) => void }) {
  return (
    <>
      {(['entrada', 'retiro', 'gasto'] as const).map((tipo) => {
        const Icono = ICONOS[tipo];
        return (
          <Boton key={tipo} className="max-lg:px-3" onClick={() => alElegir(tipo)}>
            <Icono aria-hidden size={18} strokeWidth={2.2} />
            <span className="sr-only">Registrar </span>
            <span className="max-lg:sr-only">{NOMBRE_TIPO[tipo]}</span>
          </Boton>
        );
      })}
    </>
  );
}
