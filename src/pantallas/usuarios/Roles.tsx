import { Interruptor } from '@/componentes/Interruptor';
import { Panel } from '@/componentes/Panel';
import { Pantalla } from '@/componentes/Pantalla';
import { Tabla } from '@/componentes/Tabla';
import { useConfig } from '@/datos/consultas';
import { guardarConfig } from '@/datos/escrituras';
import { NOMBRE_PERMISO, NOMBRE_ROL, PERMISOS } from '@/dominio/permisos';
import type { Permiso } from '@/dominio/tipos';

const EDITABLES = ['encargado', 'cajero'] as const;

/** Matriz de permisos: el Administrador tiene todo (no se edita); Encargado y Cajero, editables. */
export function Roles() {
  const config = useConfig();
  if (!config) return null;

  const cambiar = (rol: (typeof EDITABLES)[number], permiso: Permiso, activo: boolean) =>
    guardarConfig({
      ...config,
      roles: { ...config.roles, [rol]: { ...config.roles[rol], [permiso]: activo } },
    });
  const cuantos = (rol: (typeof EDITABLES)[number]) => PERMISOS.filter((p) => config.roles[rol][p]).length;

  return (
    <Pantalla titulo="Roles y permisos" detalle="Los cambios se aplican de inmediato en todas las tablets">
      <Panel titulo="Permisos por rol" sinRelleno className="max-w-[760px]">
        <Tabla
          etiqueta="Permisos por rol"
          filas={PERMISOS}
          clave={(p) => p}
          columnas={[
            { titulo: 'Permiso', celda: (p) => <span className="font-semibold">{NOMBRE_PERMISO[p]}</span> },
            ...EDITABLES.map((rol) => ({
              titulo: (
                <span className="flex flex-col items-center leading-tight">
                  <span>{NOMBRE_ROL[rol]}</span>
                  <span className="font-semibold">
                    {cuantos(rol)} de {PERMISOS.length}
                  </span>
                </span>
              ),
              alinear: 'centro' as const,
              ancho: 'w-36',
              celda: (p: Permiso) => (
                <Interruptor
                  soloInterruptor
                  etiqueta={`${NOMBRE_PERMISO[p]} (${NOMBRE_ROL[rol]})`}
                  activo={config.roles[rol][p]}
                  alCambiar={(activo) => void cambiar(rol, p, activo)}
                />
              ),
            })),
          ]}
        />
        <p className="border-t border-divisor px-5 py-3.5 text-etiqueta text-secundario">
          El Administrador tiene todos los permisos y es el único que entra a Usuarios y Ajustes.
        </p>
      </Panel>
    </Pantalla>
  );
}
