import { Outlet } from 'react-router';
import { AvisosSync } from '@/componentes/AvisosSync';
import { DialogoAutorizacion } from '@/componentes/DialogoAutorizacion';
import { IndicadorConexion } from '@/componentes/IndicadorConexion';
import { MenuUsuario } from '@/componentes/MenuUsuario';
import { Shell, type EnlaceRiel } from '@/componentes/Shell';
import { useConfig, useCuentasAbiertas, useDispositivoActual } from '@/datos/consultas';
import { NOMBRE_ROL } from '@/dominio/permisos';
import { useBloqueoPorInactividad } from '@/estado/inactividad';
import { useSeccionesPermitidas } from '@/estado/secciones';
import { useSesion, useUsuarioActivo } from '@/estado/sesion';
import { useReconexionImpresora } from '@/impresion/usarImpresora';
import { SECCIONES_BARRA_INFERIOR } from '@/secciones';

/** La app con sesión: el Shell de la dirección B conectado a los datos (secciones, cuentas, usuario). */
export function Marco() {
  useBloqueoPorInactividad();
  useReconexionImpresora();
  const config = useConfig();
  const dispositivo = useDispositivoActual();
  const { usuario } = useUsuarioActivo();
  const bloquear = useSesion((s) => s.bloquear);
  const secciones = useSeccionesPermitidas();
  const abiertas = useCuentasAbiertas()?.length ?? 0;

  const enlaces: EnlaceRiel[] = secciones.map((s) => ({
    a: s.ruta.split('/').slice(0, 2).join('/'),
    nombre: s.nombre,
    icono: s.icono,
    principal: SECCIONES_BARRA_INFERIOR.includes(s.id),
    ...(s.id === 'cuentas' && abiertas > 0
      ? {
          insignia: abiertas,
          textoInsignia: abiertas === 1 ? '1 cuenta abierta' : `${abiertas} cuentas abiertas`,
        }
      : {}),
  }));

  return (
    <Shell
      negocio={config?.negocio.nombre ?? ''}
      enlaces={enlaces}
      avisos={<AvisosSync />}
      derecha={
        <>
          {dispositivo && (
            <span className="hidden max-w-32 truncate text-etiqueta font-semibold text-secundario lg:inline">
              {dispositivo.nombre}
            </span>
          )}
          <IndicadorConexion />
          {usuario && (
            <MenuUsuario
              nombre={usuario.nombre}
              rol={NOMBRE_ROL[usuario.rol]}
              alCambiarUsuario={bloquear}
              alBloquear={bloquear}
            />
          )}
        </>
      }
    >
      <Outlet />
      <DialogoAutorizacion />
    </Shell>
  );
}
