import { CircleAlert, TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';

/**
 * Aviso de ancho completo: ámbar (advertencia que no impide seguir) o rojo (algo falló). El texto va
 * en tinta y el color en el ícono y el fondo: `aviso` sobre `aviso-fondo` queda en 4.46:1. El texto
 * completo va en el elemento con el rol, para que los lectores de pantalla lo lean de una vez.
 */
export function Aviso({
  tono = 'aviso',
  rol,
  ayuda,
  children,
  className = '',
}: {
  tono?: 'aviso' | 'error';
  /** `alert` si hay que leerlo de inmediato; `status` si es informativo. */
  rol?: 'alert' | 'status';
  /** Una línea gris debajo (qué hacer). */
  ayuda?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const Icono = tono === 'error' ? CircleAlert : TriangleAlert;
  return (
    <div
      className={`flex gap-3 rounded-boton px-4 py-3 ${tono === 'error' ? 'bg-error/10' : 'bg-aviso-fondo'} ${className}`}
    >
      <Icono
        aria-hidden
        size={20}
        className={`mt-px shrink-0 ${tono === 'error' ? 'text-error' : 'text-aviso'}`}
      />
      <div className="min-w-0">
        <p role={rol} className="font-semibold text-tinta">
          {children}
        </p>
        {ayuda && <p className="mt-0.5 text-etiqueta text-secundario">{ayuda}</p>}
      </div>
    </div>
  );
}
