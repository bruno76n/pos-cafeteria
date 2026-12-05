import { Plus, Trash, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { Boton } from '@/componentes/Boton';
import { Campo } from '@/componentes/Campo';
import { Confirmar } from '@/componentes/Confirmar';
import { Interruptor } from '@/componentes/Interruptor';
import { Panel } from '@/componentes/Panel';
import { Pantalla } from '@/componentes/Pantalla';
import { RequierePermiso } from '@/componentes/RequierePermiso';
import { useIngredientes, useProductos } from '@/datos/consultas';
import { borrar, guardar, guardarVarios } from '@/datos/escrituras';
import { mover, siguienteOrden } from '@/dominio/orden';
import type { Ingrediente } from '@/dominio/tipos';
import { BotonesOrden } from './componentes/BotonesOrden';
import { BotonIcono } from './componentes/BotonIcono';
import { CUBRE_RENGLON, ListaTabla, type ColumnaLista } from './componentes/ListaTabla';
import { Vacio } from './componentes/Vacio';
import { contar } from './numeros';

const ID_GRUPOS = 'grupos-de-ingredientes';
const limpiarGrupo = (grupo: string) => grupo.trim() || null;

/** Alta rápida: Enter agrega y deja el cursor listo para el siguiente (el grupo se conserva). */
function AltaRapida({ ingredientes }: { ingredientes: Ingrediente[] }) {
  const [nombre, setNombre] = useState('');
  const [grupo, setGrupo] = useState('');
  const campoNombre = useRef<HTMLInputElement>(null);

  async function agregar() {
    if (!nombre.trim()) return;
    await guardar('ingredientes', {
      id: crypto.randomUUID(),
      nombre: nombre.trim(),
      grupo: limpiarGrupo(grupo),
      orden: siguienteOrden(ingredientes),
      disponible: true,
    });
    setNombre('');
    campoNombre.current?.focus();
  }

  return (
    <Panel titulo="Agregar ingredientes" detalle="Enter agrega y deja listo el siguiente.">
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          void agregar();
        }}
      >
        <Campo
          ref={campoNombre}
          etiqueta="Nuevo ingrediente"
          value={nombre}
          maxLength={30}
          placeholder="Nutella, Jamón…"
          onChange={(e) => setNombre(e.target.value)}
        />
        <Campo
          etiqueta="Grupo (opcional)"
          list={ID_GRUPOS}
          value={grupo}
          maxLength={20}
          placeholder="Dulces, Salados…"
          ayuda="Ordena los ingredientes al elegirlos en la venta."
          onChange={(e) => setGrupo(e.target.value)}
        />
        <Boton type="submit" variante="primario" tamano="grande" disabled={!nombre.trim()}>
          <Plus aria-hidden size={20} /> Agregar
        </Boton>
      </form>
    </Panel>
  );
}

/** Panel derecho al editar un ingrediente: nombre y grupo. */
function EditorIngrediente({ inicial, alCerrar }: { inicial: Ingrediente; alCerrar: () => void }) {
  const [nombre, setNombre] = useState(inicial.nombre);
  const [grupo, setGrupo] = useState(inicial.grupo ?? '');
  const [error, setError] = useState<string | null>(null);
  const titulo = `Editar ${inicial.nombre}`;
  return (
    <aside aria-label={titulo}>
      <Panel
        titulo={titulo}
        acciones={
          <BotonIcono etiqueta="Cerrar" onClick={alCerrar}>
            <X aria-hidden size={22} strokeWidth={2} />
          </BotonIcono>
        }
      >
        <form
          noValidate
          className="flex flex-col gap-4"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!nombre.trim()) return setError('Escribe el nombre.');
            const { actualizadoEn: _, ...resto } = inicial;
            await guardar('ingredientes', { ...resto, nombre: nombre.trim(), grupo: limpiarGrupo(grupo) });
            alCerrar();
          }}
        >
          <Campo
            etiqueta="Nombre"
            value={nombre}
            maxLength={30}
            error={error}
            onChange={(e) => {
              setNombre(e.target.value);
              setError(null);
            }}
          />
          <Campo
            etiqueta="Grupo (opcional)"
            list={ID_GRUPOS}
            value={grupo}
            maxLength={20}
            placeholder="Dulces, Salados…"
            onChange={(e) => setGrupo(e.target.value)}
          />
          <div className="flex gap-2">
            <Boton tamano="grande" className="flex-1" onClick={alCerrar}>
              Cancelar
            </Boton>
            <Boton type="submit" variante="primario" tamano="grande" className="flex-1">
              Guardar
            </Boton>
          </div>
        </form>
      </Panel>
    </aside>
  );
}

/** Catálogo de ingredientes: alta rápida, editar, ordenar, disponible y eliminar. */
export function Ingredientes() {
  const ingredientes = useIngredientes();
  const productos = useProductos();
  const [editando, setEditando] = useState<Ingrediente | null>(null);
  const [eliminando, setEliminando] = useState<Ingrediente | null>(null);
  if (!ingredientes || !productos) return null;
  const usanIngrediente = (id: string) => productos.filter((p) => p.armado?.permitidos?.includes(id));
  const grupos = [...new Set(ingredientes.flatMap((i) => (i.grupo ? [i.grupo] : [])))];

  /** Lo quita también de los productos que lo tenían permitido. */
  async function eliminar(ing: Ingrediente) {
    setEliminando(null);
    if (editando?.id === ing.id) setEditando(null);
    const afectados = usanIngrediente(ing.id).map(({ actualizadoEn: _, ...p }) => ({
      ...p,
      armado: p.armado && {
        ...p.armado,
        permitidos: p.armado.permitidos?.filter((id) => id !== ing.id) ?? null,
      },
    }));
    if (afectados.length) await guardarVarios('productos', afectados);
    await borrar('ingredientes', ing.id);
  }

  const columnas: ColumnaLista<Ingrediente>[] = [
    {
      titulo: 'Ingrediente',
      ancho: 'minmax(0,1.4fr)',
      celda: (ing) => (
        <button
          type="button"
          aria-label={`Editar ${ing.nombre}`}
          data-cubre
          onClick={() => setEditando(ing)}
          className={`block w-full truncate font-bold ${CUBRE_RENGLON} ${ing.disponible ? '' : 'text-tenue'}`}
        >
          {ing.nombre}
        </button>
      ),
    },
    {
      titulo: 'Grupo',
      ancho: 'minmax(0,1fr)',
      celda: (ing) => <span className="truncate text-secundario">{ing.grupo ?? 'Sin grupo'}</span>,
    },
    {
      titulo: 'Disponible',
      ancho: '80px',
      alinear: 'centro',
      control: true,
      celda: (ing) => (
        <Interruptor
          soloInterruptor
          etiqueta={`${ing.nombre} disponible`}
          activo={ing.disponible}
          alCambiar={(disponible) => void guardar('ingredientes', { ...ing, disponible })}
        />
      ),
    },
    {
      titulo: 'Mover',
      ancho: '88px',
      alinear: 'centro',
      control: true,
      celda: (ing, i) => (
        <BotonesOrden
          nombre={ing.nombre}
          primero={i === 0}
          ultimo={i === ingredientes.length - 1}
          alMover={(delta) => void guardarVarios('ingredientes', mover(ingredientes, ing.id, delta))}
        />
      ),
    },
    {
      ancho: '44px',
      control: true,
      celda: (ing) => (
        <BotonIcono peligro etiqueta={`Eliminar ${ing.nombre}`} onClick={() => setEliminando(ing)}>
          <Trash aria-hidden size={22} strokeWidth={2} />
        </BotonIcono>
      ),
    },
  ];

  const usos = eliminando ? usanIngrediente(eliminando.id).length : 0;

  return (
    <RequierePermiso permiso="crearProductos">
      <Pantalla titulo="Menú" detalle={contar(ingredientes.length, 'ingrediente', 'ingredientes')}>
        <datalist id={ID_GRUPOS}>
          {grupos.map((g) => (
            <option key={g} value={g} />
          ))}
        </datalist>
        <div className="relative grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_340px]">
          <Panel sinRelleno>
            <ListaTabla
              etiqueta="Ingredientes"
              columnas={columnas}
              filas={ingredientes}
              clave={(ing) => ing.id}
              elegida={editando?.id}
              anchoMinimo={520}
              vacio={
                <Vacio
                  titulo="Aún no hay ingredientes."
                  texto="Agrégalos aquí y después elige cuáles lleva cada producto que se arma (crepas, baguettes…)."
                />
              }
            />
          </Panel>
          <div className="order-first lg:sticky lg:top-0 lg:order-none">
            {editando ? (
              <EditorIngrediente key={editando.id} inicial={editando} alCerrar={() => setEditando(null)} />
            ) : (
              <AltaRapida ingredientes={ingredientes} />
            )}
          </div>
        </div>
      </Pantalla>
      {eliminando && (
        <Confirmar
          titulo={`¿Eliminar ${eliminando.nombre}?`}
          textoAccion="Eliminar"
          textoCancelar="Conservar"
          alConfirmar={() => void eliminar(eliminando)}
          alCancelar={() => setEliminando(null)}
        >
          <p>
            {usos > 0 ? `Se quitará de ${contar(usos, 'producto', 'productos')}. ` : ''}
            Las ventas pasadas no cambian: guardan su propia copia.
          </p>
        </Confirmar>
      )}
    </RequierePermiso>
  );
}
