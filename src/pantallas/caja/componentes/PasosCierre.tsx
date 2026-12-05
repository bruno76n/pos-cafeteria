import { Check } from 'lucide-react';
import { Fragment } from 'react';

const PASOS = ['Cuentas abiertas', 'Contar efectivo', 'Revisar diferencia', 'Imprimir corte'] as const;

export type PasoCierre = 1 | 2 | 3 | 4;

/**
 * Los cuatro pasos del cierre de caja y en cuál va: los hechos con palomita, el actual en negro y
 * los que faltan en gris. Solo indica el avance (no se toca): cada paso se hace en la pantalla.
 */
export function PasosCierre({ paso, cuentasAbiertas = 0 }: { paso: PasoCierre; cuentasAbiertas?: number }) {
  return (
    <ol aria-label="Pasos para cerrar caja" className="flex flex-wrap items-center gap-x-2 gap-y-2">
      {PASOS.map((nombre, i) => {
        const numero = i + 1;
        const estado = numero < paso ? 'hecho' : numero === paso ? 'actual' : 'falta';
        return (
          <Fragment key={nombre}>
            {i > 0 && <li aria-hidden className="hidden h-px min-w-4 flex-1 bg-borde sm:block" />}
            <li
              aria-current={estado === 'actual' ? 'step' : undefined}
              className={`flex shrink-0 items-center gap-2 text-etiqueta ${
                estado === 'actual'
                  ? 'font-extrabold text-tinta'
                  : estado === 'hecho'
                    ? 'font-semibold text-secundario'
                    : 'font-semibold text-tenue'
              }`}
            >
              <span
                aria-hidden
                className={`cifras grid size-7 shrink-0 place-items-center rounded-full text-etiqueta font-extrabold ${
                  estado === 'actual'
                    ? 'bg-tinta text-superficie'
                    : estado === 'hecho'
                      ? 'bg-pista text-tinta'
                      : 'text-tenue shadow-anillo'
                }`}
              >
                {estado === 'hecho' ? <Check size={15} strokeWidth={2.6} /> : numero}
              </span>
              {nombre}
              {numero === 1 && cuentasAbiertas > 0 && (
                <span className="cifras min-w-[20px] rounded-full bg-ambar px-1.5 text-center leading-5 font-extrabold text-tinta">
                  {cuentasAbiertas}
                </span>
              )}
              {estado === 'hecho' && <span className="sr-only">(hecho)</span>}
            </li>
          </Fragment>
        );
      })}
    </ol>
  );
}
