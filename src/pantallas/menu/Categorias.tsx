import { Plus, Trash, X } from 'lucide-react';
import { useState } from 'react';
import { BloqueColor } from '@/componentes/BloqueColor';
import { Boton } from '@/componentes/Boton';
import { Campo } from '@/componentes/Campo';
import { Confirmar } from '@/componentes/Confirmar';
import { Interruptor } from '@/componentes/Interruptor';
import { Panel } from '@/componentes/Panel';
import { Pantalla } from '@/componentes/Pantalla';
import { RequierePermiso } from '@/componentes/RequierePermiso';
import { useCategorias, useProductos } from '@/datos/consultas';
import { borrar, guardar, guardarVarios } from '@/datos/escrituras';
import { mover, siguienteOrden } from '@/dominio/orden';
import { textoPrecio } from '@/dominio/personalizacion';
import type { Categoria, Producto } from '@/dominio/tipos';
import { colorDeGrupo } from '@/estilos/paleta';
import { coloresElegibles, colorParaGrupoNuevo } from './colores';
import { BotonesOrden } from './componentes/BotonesOrden';
import { BotonIcono } from './componentes/BotonIcono';
import { CUBRE_RENGLON, ListaTabla, type ColumnaLista } from './componentes/ListaTabla';
import { MuestraColor } from './componentes/MuestraColor';
import { Vacio } from './componentes/Vacio';
import { EN_BARRA } from './estilos';
import { contar } from './numeros';

type SinFecha = Omit<Categoria, 'actualizadoEn'>;

const ID_FORMULARIO = 'formulario-grupo';

/** Panel derecho: nombre, color de la paleta en bloques y cómo se verá el grupo en Orden. */
function EditorGrupo({
  inicial,
  esNuevo,
  productos,
  alGuardar,
  alCerrar,
  alEliminar,
}: {
  inicial: SinFecha;
  esNuevo: boolean;
  /** Productos del grupo (para la vista previa). */
  productos: Producto[];
  alGuardar: (c: SinFecha) => Promise<void>;
  alCerrar: () => void;
  alEliminar: () => void;
}) {
  const [nombre, setNombre] = useState(inicial.nombre);
  const [color, setColor] = useState(() => colorDeGrupo(inicial.color).fondo);
  const [error, setError] = useState<string | null>(null);
  const par = colorDeGrupo(color);
  const titulo = esNuevo ? 'Nuevo grupo' : `Editar ${inicial.nombre}`;
  const ejemplos = productos.slice(0, 2);

  return (
    <aside aria-label={titulo}>
      <Panel
        titulo={titulo}
        acciones={
          <>
            <BotonIcono etiqueta="Cerrar" onClick={alCerrar}>
              <X aria-hidden size={22} strokeWidth={2} />
            </BotonIcono>
            <Boton type="submit" form={ID_FORMULARIO} variante="primario" tamano="grande">
              Guardar
            </Boton>
          </>
        }
      >
        <form
          id={ID_FORMULARIO}
          noValidate
          className="flex flex-col gap-5"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!nombre.trim()) return setError('Escribe el nombre.');
            await alGuardar({ ...inicial, nombre: nombre.trim(), color });
          }}
        >
          <Campo
            etiqueta="Nombre"
            value={nombre}
            maxLength={30}
            placeholder="Crepas, Bebidas frías…"
            autoFocus={esNuevo}
            error={error}
            onChange={(e) => {
              setNombre(e.target.value);
              setError(null);
            }}
          />
          <fieldset className="flex flex-col gap-1.5">
            <legend className="mb-1.5 text-etiqueta font-bold text-secundario">Color</legend>
            <div className="grid grid-cols-3 gap-2">
              {coloresElegibles(color).map((c) => (
                <BloqueColor
                  key={c.id}
                  forma="opcion"
                  color={c}
                  titulo={c.nombre}
                  elegido={color === c.fondo}
                  onClick={() => setColor(c.fondo)}
                />
              ))}
            </div>
          </fieldset>
          <div className="flex flex-col gap-1.5">
            <p className="text-etiqueta font-bold text-secundario">Así se verá en Orden</p>
            <div inert aria-hidden className="grid grid-cols-2 gap-2 rounded-bloque bg-fondo p-3">
              <BloqueColor
                tabIndex={-1}
                forma="categoria"
                color={par}
                titulo={nombre.trim() || 'Grupo nuevo'}
                elegido
                className="col-span-2"
              />
              {ejemplos.length > 0 ? (
                ejemplos.map((p) => (
                  <BloqueColor
                    key={p.id}
                    tabIndex={-1}
                    color={par}
                    titulo={p.nombre}
                    detalle={textoPrecio(p)}
                    apagado={!p.disponible}
                  />
                ))
              ) : (
                <BloqueColor tabIndex={-1} color={par} titulo="Producto" detalle="$0.00" />
              )}
            </div>
          </div>
          {!esNuevo && (
            <Boton variante="peligro" className="self-start" onClick={alEliminar}>
              <Trash aria-hidden size={18} /> Eliminar grupo
            </Boton>
          )}
        </form>
      </Panel>
    </aside>
  );
}

/** Grupos del menú (categorías): nombre y color, orden, si salen en Orden, y eliminar si están vacíos. */
export function Categorias() {
  const categorias = useCategorias();
  const productos = useProductos();
  const [editando, setEditando] = useState<SinFecha | null>(null);
  const [eliminando, setEliminando] = useState<Categoria | null>(null);
  if (!categorias || !productos) return null;
  const deGrupo = (id: string) =>
    productos.filter((p) => p.categoriaId === id).sort((a, b) => a.orden - b.orden);
  const esNuevo = editando !== null && !categorias.some((c) => c.id === editando.id);
  const activas = categorias.filter((c) => c.activa);

  const columnas: ColumnaLista<Categoria>[] = [
    {
      titulo: 'Grupo',
      ancho: 'minmax(0,1fr)',
      celda: (c) => (
        <button
          type="button"
          aria-label={`Editar ${c.nombre}`}
          data-cubre
          onClick={() => setEditando(c)}
          className={`flex items-center gap-3 ${CUBRE_RENGLON}`}
        >
          <MuestraColor color={c.color} className="size-9 rounded-[10px]" />
          <span className="min-w-0">
            <span className={`block truncate font-bold ${c.activa ? '' : 'text-tenue'}`}>{c.nombre}</span>
            <span className="block text-etiqueta text-secundario">{colorDeGrupo(c.color).nombre}</span>
          </span>
        </button>
      ),
    },
    {
      titulo: 'Productos',
      ancho: '112px',
      alinear: 'derecha',
      celda: (c) => (
        <span className="text-secundario">{contar(deGrupo(c.id).length, 'producto', 'productos')}</span>
      ),
    },
    {
      titulo: 'En Orden',
      ancho: '80px',
      alinear: 'centro',
      control: true,
      celda: (c) => (
        <Interruptor
          soloInterruptor
          etiqueta={`Mostrar ${c.nombre} en Orden`}
          activo={c.activa}
          alCambiar={(activa) => void guardar('categorias', { ...c, activa })}
        />
      ),
    },
    {
      titulo: 'Mover',
      ancho: '88px',
      alinear: 'centro',
      control: true,
      celda: (c, i) => (
        <BotonesOrden
          nombre={c.nombre}
          primero={i === 0}
          ultimo={i === categorias.length - 1}
          alMover={(delta) => void guardarVarios('categorias', mover(categorias, c.id, delta))}
        />
      ),
    },
    {
      ancho: '44px',
      control: true,
      celda: (c) => (
        <BotonIcono peligro etiqueta={`Eliminar ${c.nombre}`} onClick={() => setEliminando(c)}>
          <Trash aria-hidden size={22} strokeWidth={2} />
        </BotonIcono>
      ),
    },
  ];

  return (
    <RequierePermiso permiso="crearProductos">
      <Pantalla
        titulo="Menú"
        detalle={contar(categorias.length, 'grupo', 'grupos')}
        acciones={
          <Boton
            variante="primario"
            className={EN_BARRA}
            onClick={() =>
              setEditando({
                id: crypto.randomUUID(),
                nombre: '',
                color: colorParaGrupoNuevo(categorias.length).fondo,
                orden: siguienteOrden(categorias),
                activa: true,
              })
            }
          >
            <Plus aria-hidden size={20} /> Nuevo grupo
          </Boton>
        }
      >
        <div className="relative grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_360px]">
          <Panel sinRelleno>
            <ListaTabla
              etiqueta="Grupos"
              columnas={columnas}
              filas={categorias}
              clave={(c) => c.id}
              elegida={editando?.id}
              anchoMinimo={520}
              vacio={
                <Vacio
                  titulo="Aún no hay grupos."
                  texto="Los grupos ordenan los productos en Orden y les dan su color."
                />
              }
            />
          </Panel>
          <div className="order-first lg:sticky lg:top-0 lg:order-none">
            {editando ? (
              <EditorGrupo
                key={editando.id}
                inicial={editando}
                esNuevo={esNuevo}
                productos={deGrupo(editando.id)}
                alCerrar={() => setEditando(null)}
                alGuardar={async (c) => {
                  await guardar('categorias', c);
                  setEditando(null);
                }}
                alEliminar={() => {
                  const c = categorias.find((x) => x.id === editando.id);
                  if (c) setEliminando(c);
                }}
              />
            ) : (
              <Panel titulo="Así se ve en Orden" detalle="Toca un grupo para cambiar su nombre o su color.">
                {activas.length === 0 ? (
                  <p className="text-secundario">Ningún grupo sale en Orden.</p>
                ) : (
                  <div inert aria-hidden className="grid grid-cols-2 gap-2 rounded-bloque bg-fondo p-3">
                    {activas.map((c) => (
                      <BloqueColor
                        key={c.id}
                        tabIndex={-1}
                        forma="categoria"
                        color={colorDeGrupo(c.color)}
                        titulo={c.nombre}
                      />
                    ))}
                  </div>
                )}
              </Panel>
            )}
          </div>
        </div>
      </Pantalla>
      {eliminando &&
        (deGrupo(eliminando.id).length > 0 ? (
          <Confirmar
            titulo={`No se puede eliminar ${eliminando.nombre}`}
            textoAccion="Entendido"
            variante="primario"
            alConfirmar={() => setEliminando(null)}
            alCancelar={() => setEliminando(null)}
          >
            <p>Mueve sus productos a otro grupo o elimínalos primero.</p>
          </Confirmar>
        ) : (
          <Confirmar
            titulo={`¿Eliminar ${eliminando.nombre}?`}
            textoAccion="Eliminar"
            textoCancelar="Conservar"
            alConfirmar={() => {
              void borrar('categorias', eliminando.id);
              if (editando?.id === eliminando.id) setEditando(null);
              setEliminando(null);
            }}
            alCancelar={() => setEliminando(null)}
          >
            <p>El grupo no tiene productos.</p>
          </Confirmar>
        ))}
    </RequierePermiso>
  );
}
