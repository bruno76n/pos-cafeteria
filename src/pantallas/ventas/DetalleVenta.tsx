import { useParams } from 'react-router';
import { Historial } from './Historial';

/** Una venta elegida (`/ventas/:id`): la misma pantalla de Ventas con el detalle a la derecha. */
export function DetalleVenta() {
  const { id } = useParams();
  return <Historial ventaId={id} />;
}
