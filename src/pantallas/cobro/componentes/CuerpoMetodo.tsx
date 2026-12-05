import { CircleAlert } from 'lucide-react';
import type { ReactNode } from 'react';

/**
 * Cuerpo de un método de pago: el contenido (con scroll si no cabe) y, fijo abajo, el aviso y el botón
 * verde que confirma el pago. El botón queda en el mismo lugar en Efectivo, Tarjeta y Transferencia.
 */
export function CuerpoMetodo({
  children,
  aviso,
  accion,
}: {
  children: ReactNode;
  /** Error del pago (arriba del botón). */
  aviso?: ReactNode;
  /** El botón que confirma el pago. */
  accion: ReactNode;
}) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-5">{children}</div>
      <div className="flex shrink-0 flex-col gap-3 border-t border-borde px-5 pt-3 pb-4">
        {aviso}
        {accion}
      </div>
    </div>
  );
}

/** Error del pago, junto al botón que lo causó. */
export function AvisoCobro({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="flex items-center gap-2 font-semibold text-error">
      <CircleAlert aria-hidden size={20} className="shrink-0" />
      {children}
    </p>
  );
}

/** Clases del botón verde de cada método (72 px, como pide docs/03-interfaz.md). */
export const CLASES_ACCION = 'min-h-[72px]! w-full text-[18px]';

/** Campos de 56 px con cifras de 18 px (se aplica al contenedor de Campo y CampoDinero). */
export const CAMPO_GRANDE = '[&_input]:min-h-14 [&_input]:text-[18px] [&_input]:font-semibold';
