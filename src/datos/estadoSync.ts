import { useLiveQuery } from 'dexie-react-hooks';
import { create } from 'zustand';
import { bd } from './bd';

// Estado de la conexión y de la sincronización, para el indicador de la barra superior.
//
// Tres estados, de más a menos grave:
// - 'sin-conexion': la última petición no tuvo respuesta (sin red o timeout) o el navegador avisó
//   `offline`. Lo quita cualquier respuesta exitosa (push, pull o /api/salud).
// - 'error': la red funciona, pero el servidor respondió con error al subir o al bajar. Cada
//   dirección lleva su propio error y lo quita su siguiente éxito: un push exitoso no esconde un
//   pull que sigue fallando (y al revés).
// - 'en-linea': nada de lo anterior.

export type Conexion = 'en-linea' | 'sin-conexion' | 'error';
export type DireccionSync = 'push' | 'pull';

interface EstadoSync {
  sinRed: boolean;
  /** Último error del servidor al subir (push) o al bajar (pull); null si la última vez salió bien. */
  errores: Record<DireccionSync, string | null>;
  /** Mensaje para la pantalla de "Descargando datos": sin red, error del servidor o sesión expirada. */
  ultimoError: string | null;
}

export const useEstadoSync = create<EstadoSync>(() => ({
  sinRed: typeof navigator === 'undefined' ? false : !navigator.onLine,
  errores: { push: null, pull: null },
  ultimoError: null,
}));

export function conexionDe(estado: Pick<EstadoSync, 'sinRed' | 'errores'>): Conexion {
  if (estado.sinRed) return 'sin-conexion';
  return estado.errores.push || estado.errores.pull ? 'error' : 'en-linea';
}

export function useConexion(): Conexion {
  return useEstadoSync(conexionDe);
}

/** Detalle para el Administrador: qué falló al subir y al bajar. */
export function detalleError(estado: Pick<EstadoSync, 'errores'>): string | null {
  const partes = [
    estado.errores.push && `Al subir: ${estado.errores.push}`,
    estado.errores.pull && `Al bajar: ${estado.errores.pull}`,
  ].filter(Boolean);
  return partes.length > 0 ? partes.join(' · ') : null;
}

/** El servidor respondió bien a esa dirección (o a /api/salud, sin dirección). */
export function marcarExito(direccion?: DireccionSync) {
  useEstadoSync.setState((s) => {
    const errores = direccion ? { ...s.errores, [direccion]: null } : s.errores;
    return { sinRed: false, errores, ultimoError: errores.push ?? errores.pull ?? null };
  });
}

/** La petición no tuvo respuesta: sin red o timeout. */
export function marcarSinRed(mensaje = 'Sin conexión con el servidor.') {
  useEstadoSync.setState({ sinRed: true, ultimoError: mensaje });
}

/** El servidor respondió con error: la red sí funciona. */
export function marcarErrorServidor(direccion: DireccionSync, mensaje: string) {
  useEstadoSync.setState((s) => ({
    sinRed: false,
    errores: { ...s.errores, [direccion]: mensaje },
    ultimoError: mensaje,
  }));
}

export function marcarMensaje(mensaje: string | null) {
  useEstadoSync.setState({ ultimoError: mensaje });
}

/** Número de ventas con operaciones pendientes de subir. */
async function contarVentasPorSubir(): Promise<number> {
  const ops = await bd.outbox.where('tabla').equals('ventas').toArray();
  return new Set(ops.map((o) => o.registroId)).size;
}

export function useVentasPorSubir(): number {
  return useLiveQuery(contarVentasPorSubir, [], 0);
}
