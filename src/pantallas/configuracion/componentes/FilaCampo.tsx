import { useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { clasesEntrada } from '@/componentes/Campo';

/**
 * Campo corto en un renglón: etiqueta (y descripción) a la izquierda y la entrada a la derecha,
 * para números como la tasa de IVA. El error va debajo del renglón.
 */
export function FilaCampo({
  etiqueta,
  descripcion,
  error,
  ancho = 'w-28',
  id,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & {
  etiqueta: string;
  descripcion?: ReactNode;
  error?: string | null;
  /** Ancho de la entrada (clase de Tailwind). */
  ancho?: string;
}) {
  const generado = useId();
  const idCampo = id ?? generado;
  return (
    <div className="flex flex-col gap-1 py-2">
      <div className="flex min-h-12 items-center justify-between gap-4">
        <div className="flex min-w-0 flex-col">
          <label htmlFor={idCampo} className="font-semibold">
            {etiqueta}
          </label>
          {descripcion && <span className="text-etiqueta text-secundario">{descripcion}</span>}
        </div>
        <div className={`shrink-0 ${ancho}`}>
          <input
            id={idCampo}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${idCampo}-error` : undefined}
            className={`${clasesEntrada} cifras text-right`}
            {...props}
          />
        </div>
      </div>
      {error && (
        <p id={`${idCampo}-error`} className="text-right text-etiqueta text-error">
          {error}
        </p>
      )}
    </div>
  );
}
