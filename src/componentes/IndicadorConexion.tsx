import { Cloud, CloudAlert, CloudOff } from 'lucide-react';
import { useConexion, useVentasPorSubir } from '@/datos/estadoSync';

/**
 * "En línea", "Sin conexión: 3 ventas por subir" o "Error de sincronización" (en celular, versión
 * corta). Sin conexión es que no hay red; error es que el servidor respondió con un error.
 */
export function IndicadorConexion() {
  const conexion = useConexion();
  const porSubir = useVentasPorSubir();
  const ventas = `${porSubir} ${porSubir === 1 ? 'venta' : 'ventas'} por subir`;
  const textos = {
    'en-linea': {
      largo: porSubir > 0 ? `En línea · ${ventas}` : 'En línea',
      corto: porSubir > 0 ? `${porSubir}` : '',
    },
    'sin-conexion': {
      largo: porSubir > 0 ? `Sin conexión: ${ventas}` : 'Sin conexión',
      corto: porSubir > 0 ? `Sin red · ${porSubir}` : 'Sin red',
    },
    error: {
      largo: porSubir > 0 ? `Error de sincronización: ${ventas}` : 'Error de sincronización',
      corto: porSubir > 0 ? `Error · ${porSubir}` : 'Error',
    },
  }[conexion];
  const Icono = conexion === 'en-linea' ? Cloud : conexion === 'sin-conexion' ? CloudOff : CloudAlert;
  return (
    <span
      role="status"
      aria-label={textos.largo}
      className={`flex shrink-0 items-center gap-2 text-etiqueta ${
        conexion === 'en-linea'
          ? 'text-secundario'
          : conexion === 'sin-conexion'
            ? 'rounded-boton bg-aviso-fondo px-3 py-1 font-semibold text-aviso'
            : 'rounded-boton bg-superficie px-3 py-1 font-semibold text-error shadow-anillo'
      }`}
    >
      <Icono aria-hidden size={18} />
      <span aria-hidden className="max-sm:hidden">
        {textos.largo}
      </span>
      {textos.corto && (
        <span aria-hidden className="sm:hidden">
          {textos.corto}
        </span>
      )}
    </span>
  );
}
