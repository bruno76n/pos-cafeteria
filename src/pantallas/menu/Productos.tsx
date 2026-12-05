import { ChevronRight, Plus, Search, Trash } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { BloqueColor } from '@/componentes/BloqueColor';
import { Boton, clasesBoton } from '@/componentes/Boton';
import { clasesEntrada } from '@/componentes/Campo';
import { Confirmar } from '@/componentes/Confirmar';
import { Interruptor } from '@/componentes/Interruptor';
import { Panel } from '@/componentes/Panel';
import { Pantalla } from '@/componentes/Pantalla';
import { useCategorias, useGruposModificadores, useProductos } from '@/datos/consultas';
import { borrar, cargarMenuDeEjemplo, guardar, guardarVarios } from '@/datos/escrituras';
import { mover } from '@/dominio/orden';
import { textoPrecio } from '@/dominio/personalizacion';
import { coincide } from '@/dominio/texto';
import type { Producto } from '@/dominio/tipos';
import { useUsuarioActivo } from '@/estado/sesion';
import { colorDeGrupo } from '@/estilos/paleta';
import { BotonesOrden } from './componentes/BotonesOrden';
import { BotonIcono } from './componentes/BotonIcono';
import { CUBRE_RENGLON, ListaTabla, type ColumnaLista } from './componentes/ListaTabla';
import { MuestraColor } from './componentes/MuestraColor';
import { Vacio } from './componentes/Vacio';
import { EN_BARRA } from './estilos';
import { contar } from './numeros';

/** "2 tamaños · ingredientes · 1 extra · no va a cocina" (lo que se elige al venderlo). */
function resumenOpciones(p: Producto, gruposExistentes: Set<string>): string {
  const extras = p.gruposIds.filter((id) => gruposExistentes.has(id)).length;
  const partes = [
    p.tamanos.length > 0 && contar(p.tamanos.length, 'tamaño', 'tamaños'),
    p.armado && 'ingredientes',
    extras > 0 && contar(extras, 'extra', 'extras'),
    !p.vaACocina && 'no va a cocina',
  ].filter(Boolean) as string[];
  const texto = partes.join(' · ');
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/** Productos del menú: filtro por grupo, búsqueda, disponible, orden dentro de su grupo y eliminar. */
export function Productos() {
  const categorias = useCategorias();
  const productos = useProductos();
  const grupos = useGruposModificadores();
  const { puede } = useUsuarioActivo();
  const [busqueda, setBusqueda] = useState('');
  const [categoriaId, setCategoriaId] = useState<string | null>(null);
  const [eliminando, setEliminando] = useState<Producto | null>(null);
  const editaMenu = puede('crearProductos');

  const visibles = useMemo(() => {
    if (!productos || !categorias) return [];
    const ordenCategoria = new Map(categorias.map((c) => [c.id, c.orden]));
    return productos
      .filter((p) => (!categoriaId || p.categoriaId === categoriaId) && coincide(p.nombre, busqueda))
      .sort(
        (a, b) =>
          (ordenCategoria.get(a.categoriaId) ?? 99) - (ordenCategoria.get(b.categoriaId) ?? 99) ||
          a.orden - b.orden,
      );
  }, [productos, categorias, categoriaId, busqueda]);

  if (!productos || !categorias || !grupos) return null;
  const porId = new Map(categorias.map((c) => [c.id, c]));
  const gruposExistentes = new Set(grupos.map((g) => g.id));
  const filtro = categoriaId ? porId.get(categoriaId) : undefined;
  const hermanos = (p: Producto) =>
    productos.filter((x) => x.categoriaId === p.categoriaId).sort((a, b) => a.orden - b.orden);

  const columnas: ColumnaLista<Producto>[] = [
    {
      titulo: 'Producto',
      ancho: 'minmax(0,1.6fr)',
      celda: (p) => (
        <Link
          to={`/menu/productos/${p.id}`}
          aria-label={`Editar ${p.nombre}`}
          data-cubre
          className={`block truncate font-bold ${CUBRE_RENGLON} ${p.disponible ? '' : 'text-tenue'}`}
        >
          {p.nombre}
        </Link>
      ),
    },
    {
      titulo: 'Grupo',
      ancho: 'minmax(0,1fr)',
      celda: (p) => {
        const c = porId.get(p.categoriaId);
        return (
          <span className="flex items-center gap-2 text-secundario">
            {c && <MuestraColor color={c.color} />}
            <span className="truncate">{c?.nombre ?? 'Sin grupo'}</span>
          </span>
        );
      },
    },
    {
      titulo: 'Precio',
      ancho: '128px',
      alinear: 'derecha',
      celda: (p) => <span className="font-semibold whitespace-nowrap">{textoPrecio(p)}</span>,
    },
    {
      titulo: 'Opciones',
      ancho: 'minmax(0,1.3fr)',
      celda: (p) => (
        <span className="line-clamp-2 text-etiqueta text-tenue">{resumenOpciones(p, gruposExistentes)}</span>
      ),
    },
    {
      titulo: 'Disponible',
      ancho: '80px',
      alinear: 'centro',
      control: true,
      celda: (p) => (
        <Interruptor
          soloInterruptor
          etiqueta={`${p.nombre} disponible`}
          activo={p.disponible}
          deshabilitado={!editaMenu}
          alCambiar={(disponible) => void guardar('productos', { ...p, disponible })}
        />
      ),
    },
    ...(editaMenu
      ? ([
          {
            titulo: 'Mover',
            ancho: '88px',
            alinear: 'centro',
            control: true,
            celda: (p) => {
              const lista = hermanos(p);
              const i = lista.findIndex((x) => x.id === p.id);
              return (
                <BotonesOrden
                  nombre={p.nombre}
                  primero={i <= 0}
                  ultimo={i === lista.length - 1}
                  alMover={(delta) => void guardarVarios('productos', mover(lista, p.id, delta))}
                />
              );
            },
          },
          {
            ancho: '44px',
            control: true,
            celda: (p) => (
              <BotonIcono peligro etiqueta={`Eliminar ${p.nombre}`} onClick={() => setEliminando(p)}>
                <Trash aria-hidden size={22} strokeWidth={2} />
              </BotonIcono>
            ),
          },
        ] satisfies ColumnaLista<Producto>[])
      : []),
    {
      ancho: '20px',
      celda: () => <ChevronRight aria-hidden size={20} className="text-tenue" />,
    },
  ];

  return (
    <Pantalla
      titulo="Menú"
      detalle={contar(productos.length, 'producto', 'productos')}
      acciones={
        editaMenu &&
        productos.length > 0 && (
          <Link to="/menu/productos/nuevo" className={`${clasesBoton('primario')} ${EN_BARRA}`}>
            <Plus aria-hidden size={20} /> Agregar producto
          </Link>
        )
      }
    >
      {productos.length === 0 ? (
        <Panel>
          <Vacio
            titulo="Aún no hay productos."
            texto={
              editaMenu
                ? 'Agrega el primero o carga el menú de ejemplo para probar la venta.'
                : 'Pide a quien administra el menú que los agregue.'
            }
          >
            {editaMenu && (
              <>
                <Link to="/menu/productos/nuevo" className={clasesBoton('primario', 'grande')}>
                  Agregar producto
                </Link>
                <Boton tamano="grande" onClick={() => void cargarMenuDeEjemplo()}>
                  Cargar menú de ejemplo
                </Boton>
              </>
            )}
          </Vacio>
        </Panel>
      ) : (
        <div className="relative flex flex-col gap-3">
          <div
            role="group"
            aria-label="Filtrar por grupo"
            className="grid grid-cols-[repeat(auto-fill,minmax(132px,1fr))] gap-2"
          >
            <BloqueColor
              forma="categoria"
              titulo="Todos"
              elegido={categoriaId === null}
              // El bloque neutro lleva el anillo gris del borde, que tapa el anillo negro de elegido.
              style={categoriaId === null ? { boxShadow: 'inset 0 0 0 3px var(--color-tinta)' } : undefined}
              onClick={() => setCategoriaId(null)}
            />
            {categorias.map((c) => (
              <BloqueColor
                key={c.id}
                forma="categoria"
                color={colorDeGrupo(c.color)}
                titulo={c.nombre}
                elegido={categoriaId === c.id}
                onClick={() => setCategoriaId(c.id)}
              />
            ))}
          </div>
          <Panel
            sinRelleno
            titulo={filtro?.nombre ?? 'Todos los productos'}
            detalle={contar(visibles.length, 'producto', 'productos')}
            acciones={
              <label className="relative block w-64">
                <span className="sr-only">Buscar producto</span>
                <Search
                  aria-hidden
                  size={18}
                  className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-tenue"
                />
                <input
                  type="search"
                  placeholder="Buscar producto"
                  className={`${clasesEntrada} pl-10`}
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                />
              </label>
            }
          >
            <ListaTabla
              etiqueta="Productos"
              columnas={columnas}
              filas={visibles}
              clave={(p) => p.id}
              anchoMinimo={editaMenu ? 860 : 720}
              vacio={
                <Vacio
                  titulo="No hay productos con ese filtro."
                  texto="Prueba con otro grupo o borra la búsqueda."
                />
              }
            />
          </Panel>
        </div>
      )}
      {eliminando && (
        <Confirmar
          titulo={`¿Eliminar ${eliminando.nombre}?`}
          textoAccion="Eliminar"
          textoCancelar="Conservar"
          alConfirmar={async () => {
            await borrar('productos', eliminando.id);
            setEliminando(null);
          }}
          alCancelar={() => setEliminando(null)}
        >
          <p>Las ventas pasadas no cambian: guardan su propia copia del producto.</p>
        </Confirmar>
      )}
    </Pantalla>
  );
}
