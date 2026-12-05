import type { ComponentProps, ReactNode } from 'react';
import { Interruptor } from '@/componentes/Interruptor';
import { Panel } from '@/componentes/Panel';

/**
 * Panel blanco de formulario: renglones (Fila, Interruptor, campos) separados por divisores, de
 * orilla a orilla del relleno. `pie` va abajo, separado por un divisor (notas o acciones).
 */
export function PanelFilas({
  titulo,
  detalle,
  acciones,
  etiqueta,
  pie,
  className = '',
  children,
}: {
  titulo?: ReactNode;
  detalle?: ReactNode;
  acciones?: ReactNode;
  /** Nombre accesible del panel (lo vuelve una región). */
  etiqueta?: string;
  pie?: ReactNode;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <Panel
      titulo={titulo}
      detalle={detalle}
      acciones={acciones}
      etiqueta={etiqueta}
      sinRelleno
      className={className}
    >
      <div className="flex flex-col divide-y divide-divisor px-5 py-1">{children}</div>
      {pie && <div className="border-t border-divisor px-5 py-3.5">{pie}</div>}
    </Panel>
  );
}

/** Interruptor como renglón de un PanelFilas (la fila entera se toca). */
export function FilaInterruptor(props: ComponentProps<typeof Interruptor>) {
  return (
    <div className="py-1">
      <Interruptor {...props} />
    </div>
  );
}
