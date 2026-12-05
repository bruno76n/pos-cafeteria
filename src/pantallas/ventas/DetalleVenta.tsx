import { useParams } from 'react-router';
import { Pestanas } from '@/componentes/Pestanas';
import { Historial } from './Historial';

/**
 * Una venta elegida (`/ventas/:id`): la misma pantalla de Ventas con el detalle a la derecha.
 * Esta ruta no está dentro de las subsecciones de rutas.tsx, así que dibuja el mismo switch
 * (Historial elegido) para que la pantalla no salte al elegir una venta.
 */
export function DetalleVenta() {
  const { id } = useParams();
  return (
    <>
      <Pestanas
        pestanas={[
          { a: '/ventas', texto: 'Historial' },
          { a: '/ventas/devoluciones', texto: 'Devoluciones' },
        ]}
      />
      <Historial ventaId={id} />
    </>
  );
}
