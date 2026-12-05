import { useId, type InputHTMLAttributes, type ReactNode, type Ref } from 'react';

export interface PropsCampo extends InputHTMLAttributes<HTMLInputElement> {
  etiqueta: string;
  error?: string | null;
  ayuda?: ReactNode;
  ref?: Ref<HTMLInputElement>;
}

export const clasesEntrada =
  'min-h-12 w-full rounded-boton border border-borde bg-superficie px-3.5 text-normal text-tinta placeholder:text-tenue focus:border-tinta focus:outline-none focus:ring-2 focus:ring-tinta/15 disabled:bg-fondo aria-invalid:border-error';

export function Campo({ etiqueta, error, ayuda, id, className = '', ...props }: PropsCampo) {
  const idGenerado = useId();
  const idCampo = id ?? idGenerado;
  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <label htmlFor={idCampo} className="text-etiqueta font-bold text-secundario">
        {etiqueta}
      </label>
      <input
        id={idCampo}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${idCampo}-error` : undefined}
        className={clasesEntrada}
        {...props}
      />
      {ayuda && !error && <p className="text-etiqueta text-secundario">{ayuda}</p>}
      {error && (
        <p id={`${idCampo}-error`} className="text-etiqueta text-error">
          {error}
        </p>
      )}
    </div>
  );
}
