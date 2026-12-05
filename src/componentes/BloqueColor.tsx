import { useRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import type { ColorGrupo } from '@/estilos/paleta';

/** Un grupo de la paleta, `neutro` (blanco con borde) o `dinero` (verde pantano, solo pagos). */
export type ColorBloque = ColorGrupo | 'neutro' | 'dinero';

const PULSACION_LARGA_MS = 550;

const FORMAS = {
  categoria: 'flex h-14 items-center justify-center gap-2 px-3 text-center text-[14.5px] font-extrabold',
  producto: 'flex h-[120px] flex-col items-start justify-between p-3.5 text-left',
  opcion: 'flex min-h-[52px] items-center gap-2.5 px-4 text-left font-bold',
} as const;

interface PropsBloque extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'color' | 'title'> {
  forma?: keyof typeof FORMAS;
  color?: ColorBloque;
  titulo: ReactNode;
  /** Precio o detalle (abajo en productos, a la derecha en opciones). */
  detalle?: ReactNode;
  /** Cuántos hay en la cuenta (círculo negro arriba a la derecha). */
  contador?: number;
  elegido?: boolean;
  icono?: ReactNode;
  /** Se ve apagado y no responde al toque (sí a la pulsación larga). */
  apagado?: boolean;
  alMantener?: () => void;
}

/**
 * Bloque de color completo para elegir: categoría, producto u opción (tamaño, ingrediente, método
 * de pago, pago rápido). El producto toma el color de su grupo; el elegido lleva anillo negro.
 */
export function BloqueColor({
  forma = 'producto',
  color = 'neutro',
  titulo,
  detalle,
  contador,
  elegido = false,
  icono,
  apagado = false,
  alMantener,
  onClick,
  className = '',
  style,
  ...props
}: PropsBloque) {
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mantenido = useRef(false);
  const cancelar = () => {
    if (temporizador.current) clearTimeout(temporizador.current);
    temporizador.current = null;
  };
  const tono =
    color === 'neutro'
      ? 'bg-superficie text-tinta'
      : color === 'dinero'
        ? 'bg-pantano text-white'
        : '';
  // Una sola sombra: el anillo negro de elegido reemplaza al anillo gris del bloque neutro.
  const sombra = elegido
    ? 'shadow-[inset_0_0_0_3px_var(--color-tinta)]'
    : color === 'neutro'
      ? 'shadow-anillo'
      : '';
  const estiloColor = typeof color === 'object' ? { background: color.fondo, color: color.texto } : undefined;
  return (
    <button
      type="button"
      aria-pressed={forma === 'producto' ? undefined : elegido}
      aria-disabled={apagado || undefined}
      {...props}
      style={{ ...estiloColor, ...style }}
      onPointerDown={
        alMantener
          ? () => {
              mantenido.current = false;
              temporizador.current = setTimeout(() => {
                mantenido.current = true;
                alMantener();
              }, PULSACION_LARGA_MS);
            }
          : undefined
      }
      onPointerUp={alMantener ? cancelar : undefined}
      onPointerLeave={alMantener ? cancelar : undefined}
      onPointerCancel={alMantener ? cancelar : undefined}
      onContextMenu={alMantener ? (e) => e.preventDefault() : undefined}
      onClick={(e) => {
        if (mantenido.current) return void (mantenido.current = false);
        if (!apagado) onClick?.(e);
      }}
      className={`relative select-none rounded-bloque transition-transform duration-100 active:scale-[0.98] disabled:opacity-40 ${FORMAS[forma]} ${tono} ${sombra} ${apagado ? 'opacity-45' : ''} ${className}`}
    >
      {forma === 'producto' ? (
        <>
          <span
            className={`line-clamp-2 pr-7 text-producto leading-tight font-extrabold ${apagado ? 'line-through' : ''}`}
          >
            {titulo}
          </span>
          {detalle && <span className="cifras text-normal font-bold">{detalle}</span>}
        </>
      ) : (
        <>
          {icono}
          <span className="min-w-0">{titulo}</span>
          {detalle && (
            <span className="cifras ml-auto text-etiqueta font-semibold opacity-80">{detalle}</span>
          )}
        </>
      )}
      {contador !== undefined && contador > 0 && (
        <span
          aria-label={`${contador} en la cuenta`}
          className="cifras absolute top-2.5 right-2.5 grid h-[26px] min-w-[26px] place-items-center rounded-full bg-tinta px-1.5 text-[13px] font-extrabold text-superficie"
        >
          {contador}
        </span>
      )}
    </button>
  );
}
