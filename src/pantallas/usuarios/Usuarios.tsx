import { Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import { Boton } from '@/componentes/Boton';
import { Campo } from '@/componentes/Campo';
import { Fila } from '@/componentes/Fila';
import { Hoja } from '@/componentes/Hoja';
import { Insignia } from '@/componentes/Insignia';
import { Interruptor } from '@/componentes/Interruptor';
import { Panel } from '@/componentes/Panel';
import { Pantalla } from '@/componentes/Pantalla';
import { Switch } from '@/componentes/Switch';
import { Tabla } from '@/componentes/Tabla';
import { useConfig, useUsuarios } from '@/datos/consultas';
import { guardar } from '@/datos/escrituras';
import { NOMBRE_ROL, PERMISOS, validarUltimoAdmin } from '@/dominio/permisos';
import { crearPin, esPinValido, pinEnUso } from '@/dominio/pin';
import type { Rol, Usuario } from '@/dominio/tipos';

interface Edicion {
  id: string;
  nombre: string;
  rol: Rol;
  activo: boolean;
  nuevo: boolean;
}

const ROLES: readonly Rol[] = ['admin', 'encargado', 'cajero'];

const soloNumeros = (v: string) => v.replace(/\D/g, '').slice(0, 6);

function FormularioUsuario({
  inicial,
  usuarios,
  alCerrar,
}: {
  inicial: Edicion;
  usuarios: Usuario[];
  alCerrar: () => void;
}) {
  const [u, setU] = useState(inicial);
  const [pin, setPin] = useState('');
  const [confirmacion, setConfirmacion] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const cambiar = (cambios: Partial<Edicion>) => setU((x) => ({ ...x, ...cambios }));
  const existente = usuarios.find((x) => x.id === u.id);

  async function guardarUsuario() {
    if (!u.nombre.trim()) return setError('Escribe el nombre.');
    const ultimo = validarUltimoAdmin(usuarios, u);
    if (ultimo) return setError(ultimo);
    if (u.nuevo || pin) {
      if (!esPinValido(pin)) return setError('El PIN debe tener de 4 a 6 números.');
      if (pin !== confirmacion) return setError('Los PIN no coinciden.');
      if (await pinEnUso(usuarios, pin, u.id)) return setError('Ese PIN ya lo usa otro usuario. Elige otro.');
    }
    setGuardando(true);
    const credenciales = pin
      ? await crearPin(pin)
      : { pinHash: existente!.pinHash, pinSal: existente!.pinSal };
    await guardar('usuarios', {
      id: u.id,
      nombre: u.nombre.trim(),
      rol: u.rol,
      activo: u.activo,
      ...credenciales,
    });
    alCerrar();
  }

  return (
    <Hoja
      titulo={u.nuevo ? 'Nuevo usuario' : `Editar ${inicial.nombre}`}
      centrada
      ancho="max-w-lg"
      alCerrar={alCerrar}
      pie={
        <div className="flex justify-end gap-2">
          <Boton tamano="grande" onClick={alCerrar}>
            Cancelar
          </Boton>
          <Boton variante="primario" tamano="grande" disabled={guardando} onClick={guardarUsuario}>
            Guardar
          </Boton>
        </div>
      }
    >
      <div className="flex flex-col gap-5">
        <Campo
          etiqueta="Nombre"
          value={u.nombre}
          maxLength={30}
          onChange={(e) => cambiar({ nombre: e.target.value })}
        />
        <Switch
          etiquetaVisible
          ancho
          etiqueta="Rol"
          valor={u.rol}
          alCambiar={(rol) => cambiar({ rol })}
          opciones={ROLES.map((r) => ({ valor: r, texto: NOMBRE_ROL[r] }))}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo
            etiqueta={u.nuevo ? 'PIN (4 a 6 números)' : 'PIN nuevo (opcional)'}
            type="password"
            inputMode="numeric"
            autoComplete="new-password"
            value={pin}
            onChange={(e) => setPin(soloNumeros(e.target.value))}
          />
          <Campo
            etiqueta="Confirma el PIN"
            type="password"
            inputMode="numeric"
            autoComplete="new-password"
            value={confirmacion}
            onChange={(e) => setConfirmacion(soloNumeros(e.target.value))}
          />
        </div>
        <div className="border-t border-divisor pt-3">
          <Interruptor
            etiqueta="Activo"
            descripcion="Los usuarios no se borran: se desactivan y sus ventas guardan su nombre."
            activo={u.activo}
            alCambiar={(activo) => cambiar({ activo })}
          />
        </div>
        {error && (
          <p className="rounded-boton bg-error/10 px-3.5 py-3 font-bold text-error" role="alert">
            {error}
          </p>
        )}
      </div>
    </Hoja>
  );
}

/** Qué puede hacer cada rol y cuántas personas activas lo tienen. */
function ResumenRoles({ usuarios }: { usuarios: Usuario[] }) {
  const config = useConfig();
  if (!config) return null;
  const personas = (rol: Rol) => {
    const n = usuarios.filter((u) => u.activo && u.rol === rol).length;
    return n === 1 ? '1 persona' : `${n} personas`;
  };
  const permisos = (rol: 'encargado' | 'cajero') =>
    `${PERMISOS.filter((p) => config.roles[rol][p]).length} de ${PERMISOS.length} permisos`;
  return (
    <Panel titulo="Roles" sinRelleno className="lg:w-[340px]">
      <div className="flex flex-col divide-y divide-divisor px-5 py-1">
        <Fila etiqueta="Administrador" descripcion="Todos, también Usuarios y Ajustes">
          <span className="text-etiqueta text-secundario">{personas('admin')}</span>
        </Fila>
        <Fila etiqueta="Encargado" descripcion={permisos('encargado')}>
          <span className="text-etiqueta text-secundario">{personas('encargado')}</span>
        </Fila>
        <Fila etiqueta="Cajero" descripcion={permisos('cajero')}>
          <span className="text-etiqueta text-secundario">{personas('cajero')}</span>
        </Fila>
      </div>
      <p className="border-t border-divisor px-5 py-3.5 text-etiqueta text-secundario">
        Los permisos de Encargado y Cajero se cambian en Roles y permisos.
      </p>
    </Panel>
  );
}

/** Usuarios: nombre, rol y estado; crear y editar (PIN único, protección del último Administrador). */
export function Usuarios() {
  const usuarios = useUsuarios();
  const [editando, setEditando] = useState<Edicion | null>(null);
  if (!usuarios) return null;
  const ordenados = [...usuarios].sort(
    (a, b) => Number(b.activo) - Number(a.activo) || a.nombre.localeCompare(b.nombre, 'es'),
  );
  const activos = usuarios.filter((u) => u.activo).length;
  const inactivos = usuarios.length - activos;

  return (
    <Pantalla
      titulo="Usuarios"
      detalle="El PIN identifica a cada persona"
      acciones={
        <Boton
          variante="primario"
          className="h-[52px]"
          onClick={() =>
            setEditando({ id: crypto.randomUUID(), nombre: '', rol: 'cajero', activo: true, nuevo: true })
          }
        >
          <Plus aria-hidden size={20} /> Nuevo usuario
        </Boton>
      }
    >
      <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_auto]">
        <Panel
          titulo="Personas"
          detalle={`${activos} ${activos === 1 ? 'activa' : 'activas'}${inactivos ? ` · ${inactivos} ${inactivos === 1 ? 'inactiva' : 'inactivas'}` : ''}`}
          sinRelleno
        >
          <Tabla
            etiqueta="Usuarios"
            filas={ordenados}
            clave={(u) => u.id}
            vacio="Todavía no hay usuarios."
            columnas={[
              {
                titulo: 'Persona',
                celda: (u) => (
                  <span className={u.activo ? '' : 'text-secundario'}>
                    <b className="font-bold">{u.nombre}</b>
                    <span className="text-tenue"> · {NOMBRE_ROL[u.rol]}</span>
                  </span>
                ),
              },
              {
                titulo: 'Estado',
                ancho: 'w-32',
                celda: (u) =>
                  u.activo ? <Insignia tono="exito">Activo</Insignia> : <Insignia>Inactivo</Insignia>,
              },
              {
                titulo: <span className="sr-only">Acciones</span>,
                alinear: 'derecha',
                ancho: 'w-32',
                celda: (u) => (
                  <Boton
                    tamano="chico"
                    aria-label={`Editar ${u.nombre}`}
                    onClick={() =>
                      setEditando({ id: u.id, nombre: u.nombre, rol: u.rol, activo: u.activo, nuevo: false })
                    }
                  >
                    <Pencil aria-hidden size={16} /> Editar
                  </Boton>
                ),
              },
            ]}
          />
        </Panel>
        <ResumenRoles usuarios={usuarios} />
      </div>
      {editando && (
        <FormularioUsuario inicial={editando} usuarios={usuarios} alCerrar={() => setEditando(null)} />
      )}
    </Pantalla>
  );
}
