import { Plus, Trash, X } from 'lucide-react';
import { useState } from 'react';
import { Boton } from '@/componentes/Boton';
import { Campo, clasesEntrada } from '@/componentes/Campo';
import { CampoDinero } from '@/componentes/CampoDinero';
import { Confirmar } from '@/componentes/Confirmar';
import { Fila } from '@/componentes/Fila';
import { Hoja } from '@/componentes/Hoja';
import { Interruptor } from '@/componentes/Interruptor';
import { Panel } from '@/componentes/Panel';
import { Pantalla } from '@/componentes/Pantalla';
import { RequierePermiso } from '@/componentes/RequierePermiso';
import { Switch } from '@/componentes/Switch';
import { useGruposModificadores, useProductos } from '@/datos/consultas';
import { borrar, guardar, guardarVarios } from '@/datos/escrituras';
import { esquemaGrupoModificadores } from '@/dominio/esquemas';
import { indicacionGrupo, resumenOpciones } from '@/dominio/modificadores';
import { mover, siguienteOrden } from '@/dominio/orden';
import type { GrupoModificadores, OpcionModificador } from '@/dominio/tipos';
import { BotonesOrden } from './componentes/BotonesOrden';
import { BotonIcono } from './componentes/BotonIcono';
import { CUBRE_RENGLON, ListaTabla, type ColumnaLista } from './componentes/ListaTabla';
import { Vacio } from '@/componentes/Vacio';
import { EN_BARRA, EN_FILA } from './estilos';
import { contar } from '@/dominio/textos';
import { leerEntero } from './numeros';

type Grupo = Omit<GrupoModificadores, 'actualizadoEn'>;

const NUEVO = 'Nuevo grupo de opciones';

const opcionNueva = (): OpcionModificador => ({
  id: crypto.randomUUID(),
  nombre: '',
  precioExtra: 0,
  porDefecto: false,
  disponible: true,
});

/** Ajusta mínimo, máximo y opciones por defecto a lo que permite el tipo. */
function normalizar(g: Grupo): Grupo {
  const opciones = g.opciones.map((o) => ({ ...o, nombre: o.nombre.trim() })).filter((o) => o.nombre);
  if (g.tipo === 'unico') {
    let yaHayDefecto = false;
    return {
      ...g,
      min: g.obligatorio ? 1 : 0,
      max: 1,
      opciones: opciones.map((o) => {
        const porDefecto = o.porDefecto && !yaHayDefecto;
        if (porDefecto) yaHayDefecto = true;
        return { ...o, porDefecto };
      }),
    };
  }
  return { ...g, min: g.obligatorio ? Math.max(1, g.min) : g.min, opciones };
}

function FormularioGrupo({ inicial, alCerrar }: { inicial: Grupo; alCerrar: () => void }) {
  const [grupo, setGrupo] = useState<Grupo>(inicial);
  const [error, setError] = useState<string | null>(null);
  const cambiar = (cambios: Partial<Grupo>) => {
    setGrupo((g) => ({ ...g, ...cambios }));
    setError(null);
  };
  const cambiarOpcion = (id: string, cambios: Partial<OpcionModificador>) => {
    setGrupo((g) => ({
      ...g,
      opciones: g.opciones.map((o) =>
        o.id === id
          ? { ...o, ...cambios }
          : cambios.porDefecto && g.tipo === 'unico'
            ? { ...o, porDefecto: false }
            : o,
      ),
    }));
    setError(null);
  };

  async function guardarGrupo() {
    const listo = normalizar(grupo);
    if (!listo.nombre.trim()) return setError('Escribe el nombre del grupo.');
    if (listo.opciones.length === 0) return setError('Agrega al menos una opción.');
    if (listo.tipo === 'multiple' && listo.max > listo.opciones.length) {
      return setError(`El máximo no puede pasar de ${listo.opciones.length} (las opciones del grupo).`);
    }
    const r = esquemaGrupoModificadores.safeParse({ ...listo, actualizadoEn: new Date().toISOString() });
    if (!r.success) return setError(r.error.issues[0]?.message ?? 'Revisa los datos del grupo.');
    await guardar('gruposModificadores', { ...listo, nombre: listo.nombre.trim() });
    alCerrar();
  }

  const columnas: ColumnaLista<OpcionModificador>[] = [
    {
      titulo: 'Opción',
      ancho: 'minmax(0,1fr)',
      celda: (o, i) => (
        <input
          aria-label={`Nombre de la opción ${i + 1}`}
          className={clasesEntrada}
          value={o.nombre}
          maxLength={30}
          placeholder="Entera, Avena…"
          onChange={(e) => cambiarOpcion(o.id, { nombre: e.target.value })}
        />
      ),
    },
    {
      titulo: 'Precio extra',
      ancho: '120px',
      celda: (o, i) => (
        <CampoDinero
          etiqueta={`Precio extra de la opción ${i + 1}`}
          className={EN_FILA}
          valor={o.precioExtra}
          alCambiar={(precioExtra) => cambiarOpcion(o.id, { precioExtra: precioExtra ?? 0 })}
        />
      ),
    },
    {
      titulo: 'Por defecto',
      ancho: '88px',
      alinear: 'centro',
      celda: (o, i) => (
        <Interruptor
          soloInterruptor
          etiqueta={`Opción ${i + 1} por defecto`}
          activo={o.porDefecto}
          alCambiar={(porDefecto) => cambiarOpcion(o.id, { porDefecto })}
        />
      ),
    },
    {
      titulo: 'Disponible',
      ancho: '80px',
      alinear: 'centro',
      celda: (o, i) => (
        <Interruptor
          soloInterruptor
          etiqueta={`Opción ${i + 1} disponible`}
          activo={o.disponible}
          alCambiar={(disponible) => cambiarOpcion(o.id, { disponible })}
        />
      ),
    },
    {
      ancho: '44px',
      celda: (o, i) => (
        <BotonIcono
          etiqueta={`Quitar la opción ${i + 1}`}
          onClick={() => cambiar({ opciones: grupo.opciones.filter((x) => x.id !== o.id) })}
        >
          <X aria-hidden size={22} strokeWidth={2} />
        </BotonIcono>
      ),
    },
  ];

  return (
    <Hoja
      titulo={inicial.nombre ? `Editar ${inicial.nombre}` : NUEVO}
      alCerrar={alCerrar}
      pie={
        <div className="flex items-center justify-end gap-4">
          {error && (
            <p className="flex-1 font-bold text-error" role="alert">
              {error}
            </p>
          )}
          <Boton variante="primario" tamano="grande" className="min-w-40" onClick={guardarGrupo}>
            Guardar
          </Boton>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        <Campo
          etiqueta="Nombre"
          placeholder="Leche, Extras…"
          value={grupo.nombre}
          maxLength={30}
          onChange={(e) => cambiar({ nombre: e.target.value })}
        />
        <div className="rounded-panel px-5 shadow-anillo">
          <Fila etiqueta="Tipo" descripcion="Se elige una sola opción o varias.">
            <Switch
              etiqueta="Tipo"
              valor={grupo.tipo}
              alCambiar={(tipo) => cambiar({ tipo, max: tipo === 'unico' ? 1 : Math.max(grupo.max, 2) })}
              opciones={[
                { valor: 'unico', texto: 'Una opción' },
                { valor: 'multiple', texto: 'Varias opciones' },
              ]}
            />
          </Fila>
          <div className="border-b border-divisor py-1 last:border-b-0">
            <Interruptor
              etiqueta="Obligatorio"
              descripcion="No se puede agregar el producto sin elegir."
              activo={grupo.obligatorio}
              alCambiar={(obligatorio) => cambiar({ obligatorio })}
            />
          </div>
          {grupo.tipo === 'multiple' && (
            <Fila etiqueta="Mínimo y máximo" descripcion="Cuántas opciones se pueden elegir.">
              <Campo
                etiqueta="Mínimo"
                inputMode="numeric"
                className={`w-20 ${EN_FILA}`}
                value={String(grupo.min)}
                onChange={(e) => cambiar({ min: leerEntero(e.target.value) ?? 0 })}
              />
              <span aria-hidden className="text-secundario">
                a
              </span>
              <Campo
                etiqueta="Máximo"
                inputMode="numeric"
                className={`w-20 ${EN_FILA}`}
                value={String(grupo.max)}
                onChange={(e) => cambiar({ max: leerEntero(e.target.value) || 1 })}
              />
            </Fila>
          )}
        </div>
        <div className="overflow-hidden rounded-panel shadow-anillo">
          <ListaTabla
            etiqueta="Opciones"
            columnas={columnas}
            filas={grupo.opciones}
            clave={(o) => o.id}
            anchoMinimo={560}
            vacio={<p className="px-5 py-4 text-secundario">Sin opciones todavía.</p>}
          />
        </div>
        <Boton
          className="self-start"
          onClick={() => cambiar({ opciones: [...grupo.opciones, opcionNueva()] })}
        >
          <Plus aria-hidden size={18} /> Agregar opción
        </Boton>
      </div>
    </Hoja>
  );
}

/** Grupos de opciones (extras y modificadores): lista, orden, crear/editar con sus opciones y eliminar. */
export function Modificadores() {
  const grupos = useGruposModificadores();
  const productos = useProductos();
  const [editando, setEditando] = useState<Grupo | null>(null);
  const [eliminando, setEliminando] = useState<GrupoModificadores | null>(null);
  if (!grupos || !productos) return null;
  const usanGrupo = (id: string) => productos.filter((p) => p.gruposIds.includes(id));

  async function eliminar(g: GrupoModificadores) {
    setEliminando(null);
    const afectados = usanGrupo(g.id).map(({ actualizadoEn: _, ...p }) => ({
      ...p,
      gruposIds: p.gruposIds.filter((id) => id !== g.id),
    }));
    if (afectados.length) await guardarVarios('productos', afectados);
    await borrar('gruposModificadores', g.id);
  }

  const columnas: ColumnaLista<GrupoModificadores>[] = [
    {
      titulo: 'Grupo',
      ancho: 'minmax(0,1fr)',
      celda: (g) => (
        <button
          type="button"
          aria-label={`Editar ${g.nombre}`}
          data-cubre
          onClick={() => setEditando(g)}
          className={`block w-full ${CUBRE_RENGLON}`}
        >
          <span className="font-bold">{g.nombre}</span>{' '}
          <span className="text-secundario">{indicacionGrupo(g)}</span>
        </button>
      ),
    },
    {
      titulo: 'Opciones',
      ancho: 'minmax(0,1.6fr)',
      celda: (g) => <span className="line-clamp-2 text-etiqueta text-secundario">{resumenOpciones(g)}</span>,
    },
    {
      titulo: 'Productos',
      ancho: '120px',
      alinear: 'derecha',
      celda: (g) => (
        <span className="text-secundario">En {contar(usanGrupo(g.id).length, 'producto', 'productos')}</span>
      ),
    },
    {
      titulo: 'Mover',
      ancho: '88px',
      alinear: 'centro',
      control: true,
      celda: (g, i) => (
        <BotonesOrden
          nombre={g.nombre}
          primero={i === 0}
          ultimo={i === grupos.length - 1}
          alMover={(delta) => void guardarVarios('gruposModificadores', mover(grupos, g.id, delta))}
        />
      ),
    },
    {
      ancho: '44px',
      control: true,
      celda: (g) => (
        <BotonIcono peligro etiqueta={`Eliminar ${g.nombre}`} onClick={() => setEliminando(g)}>
          <Trash aria-hidden size={22} strokeWidth={2} />
        </BotonIcono>
      ),
    },
  ];

  const usos = eliminando ? usanGrupo(eliminando.id).length : 0;

  return (
    <RequierePermiso permiso="crearProductos">
      <Pantalla
        titulo="Menú"
        detalle={contar(grupos.length, 'grupo de opciones', 'grupos de opciones')}
        acciones={
          <Boton
            variante="primario"
            className={EN_BARRA}
            onClick={() =>
              setEditando({
                id: crypto.randomUUID(),
                nombre: '',
                tipo: 'unico',
                obligatorio: false,
                min: 0,
                max: 1,
                orden: siguienteOrden(grupos),
                opciones: [opcionNueva()],
              })
            }
          >
            <Plus aria-hidden size={20} /> {NUEVO}
          </Boton>
        }
      >
        <Panel
          sinRelleno
          titulo="Extras y modificadores"
          detalle="Se asignan a cada producto en Opciones adicionales."
        >
          <ListaTabla
            etiqueta="Grupos de opciones"
            columnas={columnas}
            filas={grupos}
            clave={(g) => g.id}
            elegida={editando?.id}
            anchoMinimo={640}
            vacio={
              <Vacio titulo="Aún no hay grupos de opciones.">
                Leche, jarabes, toppings: se ofrecen al vender los productos que los tengan.
              </Vacio>
            }
          />
        </Panel>
      </Pantalla>
      {editando && <FormularioGrupo inicial={editando} alCerrar={() => setEditando(null)} />}
      {eliminando && (
        <Confirmar
          titulo={`¿Eliminar ${eliminando.nombre}?`}
          textoAccion="Eliminar"
          textoCancelar="Conservar"
          alConfirmar={() => void eliminar(eliminando)}
          alCancelar={() => setEliminando(null)}
        >
          <p>
            {usos > 0
              ? `Se quitará de ${contar(usos, 'producto', 'productos')}. Las ventas pasadas no cambian.`
              : 'Ningún producto lo usa.'}
          </p>
        </Confirmar>
      )}
    </RequierePermiso>
  );
}
