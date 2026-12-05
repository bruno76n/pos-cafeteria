import { useId } from 'react';

/** Interruptor sí/no con etiqueta (toda la fila se puede tocar). Encendido en negro, no en verde: el verde es del dinero. */
export function Interruptor({
  etiqueta,
  descripcion,
  activo,
  alCambiar,
  deshabilitado,
  soloInterruptor = false,
}: {
  etiqueta: string;
  descripcion?: string;
  activo: boolean;
  alCambiar: (activo: boolean) => void;
  deshabilitado?: boolean;
  /** Oculta el texto (queda como aria-label), para usarlo dentro de tablas. */
  soloInterruptor?: boolean;
}) {
  const id = useId();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={activo}
      aria-label={soloInterruptor ? etiqueta : undefined}
      aria-describedby={descripcion ? id : undefined}
      disabled={deshabilitado}
      onClick={() => alCambiar(!activo)}
      className={`flex min-h-12 items-center gap-3 text-left disabled:opacity-40 ${soloInterruptor ? 'min-w-12 justify-center' : 'w-full'}`}
    >
      {!soloInterruptor && (
        <span className="flex flex-1 flex-col">
          <span className="font-semibold">{etiqueta}</span>
          {descripcion && (
            <span id={id} className="text-etiqueta text-secundario">
              {descripcion}
            </span>
          )}
        </span>
      )}
      <span
        aria-hidden
        className={`relative inline-flex h-[30px] w-[50px] shrink-0 rounded-full transition-colors ${activo ? 'bg-tinta' : 'bg-secundario/35'}`}
      >
        <span
          className={`absolute top-[3px] size-6 rounded-full bg-superficie shadow-elegido transition-transform ${activo ? 'translate-x-[23px]' : 'translate-x-[3px]'}`}
        />
      </span>
    </button>
  );
}
