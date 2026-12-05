import { CircleAlert, CloudAlert, CloudOff } from 'lucide-react';
import { useState } from 'react';
import { useErroresSync } from '@/datos/consultas';
import { describirError, reintentarErrorSync } from '@/datos/erroresSync';
import { detalleError, useConexion, useEstadoSync } from '@/datos/estadoSync';
import { motorSync } from '@/datos/sync';
import { useUsuarioActivo } from '@/estado/sesion';
import { Boton } from './Boton';

/**
 * Franja de "Sin conexión" o de "Error de sincronización" (al Administrador, con el detalle y
 * "Reintentar") y, para el Administrador, las escrituras rechazadas con "Reintentar".
 */
export function AvisosSync() {
  const conexion = useConexion();
  const detalle = useEstadoSync(detalleError);
  const errores = useErroresSync() ?? [];
  const { esAdmin } = useUsuarioActivo();
  const [reintentando, setReintentando] = useState<string | null>(null);

  async function reintentar(id: string, accion: () => Promise<unknown>) {
    setReintentando(id);
    try {
      await accion();
    } finally {
      setReintentando(null);
    }
  }

  return (
    <div aria-live="polite">
      {conexion === 'sin-conexion' && (
        <p className="flex items-center gap-2 border-b border-borde bg-aviso-fondo px-4 py-2 text-etiqueta text-aviso">
          <CloudOff aria-hidden size={18} />
          Sin conexión. Las ventas se guardan en esta tablet y se suben solas.
        </p>
      )}
      {conexion === 'error' && (
        <div className="flex flex-wrap items-center gap-3 border-b border-borde bg-superficie px-4 py-2 text-etiqueta text-error">
          <CloudAlert aria-hidden size={18} />
          <p className="flex-1">
            <span className="font-semibold">Error de sincronización.</span> Las ventas se guardan en esta
            tablet y se vuelve a intentar sola.
            {esAdmin && detalle && <span className="block text-secundario">{detalle}</span>}
          </p>
          {esAdmin && (
            <Boton
              variante="secundario"
              disabled={reintentando === 'sync'}
              onClick={() => reintentar('sync', () => motorSync.sincronizar({ forzar: true }))}
            >
              Reintentar
            </Boton>
          )}
        </div>
      )}
      {esAdmin &&
        errores.map((e) => (
          <div
            key={e.id}
            role="alert"
            className="flex flex-wrap items-center gap-3 border-b border-borde bg-superficie px-4 py-2 text-error"
          >
            <CircleAlert aria-hidden size={20} />
            <p className="flex-1">
              <span className="font-semibold">{describirError(e)} no se pudo subir.</span>{' '}
              <span className="text-etiqueta text-secundario">{e.motivo}</span>
            </p>
            <Boton
              variante="secundario"
              disabled={reintentando === e.id}
              onClick={() => reintentar(e.id, () => reintentarErrorSync(e.id))}
            >
              Reintentar
            </Boton>
          </div>
        ))}
    </div>
  );
}
