import { SECCIONES, type ContextoSeccion } from '@/secciones';
import { useUsuarioActivo } from './sesion';
import { useDispositivoActual } from '@/datos/consultas';

/** Secciones que el usuario activo puede ver en este dispositivo. */
export function useSeccionesPermitidas() {
  const { puede, esAdmin } = useUsuarioActivo();
  const dispositivo = useDispositivoActual();
  const contexto: ContextoSeccion = {
    puede,
    esAdmin,
    esCaja: dispositivo?.tipo === 'caja' && dispositivo.activo,
  };
  return SECCIONES.filter((s) => s.visible(contexto));
}
