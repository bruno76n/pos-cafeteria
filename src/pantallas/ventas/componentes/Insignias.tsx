import { CloudUpload } from 'lucide-react';
import { Insignia, type TonoInsignia } from '@/componentes/Insignia';
import { NOMBRE_ESTADO } from '@/dominio/historial';
import type { EstadoVenta } from '@/dominio/tipos';

const TONO_ESTADO: Record<EstadoVenta, TonoInsignia> = {
  pagada: 'exito',
  cancelada: 'error',
  devuelta_parcial: 'aviso',
  devuelta: 'aviso',
};

/** Estado de la venta: Pagada, Cancelada, Devuelta parcial o Devuelta. */
export function InsigniaEstado({ estado }: { estado: EstadoVenta }) {
  return <Insignia tono={TONO_ESTADO[estado]}>{NOMBRE_ESTADO[estado]}</Insignia>;
}

/** "Por subir": Insignia de aviso con la nube en lugar del punto. */
export function InsigniaPorSubir() {
  return (
    <Insignia
      tono="aviso"
      icono={<CloudUpload aria-hidden size={14} strokeWidth={2.4} className="shrink-0" />}
    >
      Por subir
    </Insignia>
  );
}
