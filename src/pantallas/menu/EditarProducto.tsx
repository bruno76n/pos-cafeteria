import { ImageIcon, ImagePlus, Lock, Trash } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { BloqueColor } from '@/componentes/BloqueColor';
import { Boton, clasesBoton } from '@/componentes/Boton';
import { Campo } from '@/componentes/Campo';
import { CampoDinero } from '@/componentes/CampoDinero';
import { Confirmar } from '@/componentes/Confirmar';
import { comprimirImagen } from '@/componentes/imagen';
import { Interruptor } from '@/componentes/Interruptor';
import { Panel } from '@/componentes/Panel';
import { Pantalla } from '@/componentes/Pantalla';
import { useCategorias, useGruposModificadores, useIngredientes, useProductos } from '@/datos/consultas';
import { borrar, guardar } from '@/datos/escrituras';
import { esquemaProducto } from '@/dominio/esquemas';
import { siguienteOrden } from '@/dominio/orden';
import { textoPrecio } from '@/dominio/personalizacion';
import type { Categoria, GrupoModificadores, Ingrediente, Producto } from '@/dominio/tipos';
import { pedirAutorizacion } from '@/estado/autorizacion';
import { useUsuarioActivo } from '@/estado/sesion';
import { colorDeGrupo } from '@/estilos/paleta';
import { ArmadoProducto } from './ArmadoProducto';
import { Vacio } from '@/componentes/Vacio';
import { EN_BARRA } from './estilos';
import { OpcionesAdicionales } from './OpcionesAdicionales';
import { TamanosProducto } from './TamanosProducto';

type ProductoEditable = Omit<Producto, 'actualizadoEn'>;

const ID_FORMULARIO = 'formulario-producto';

function Formulario({
  inicial,
  esNuevo,
  categorias,
  grupos,
  ingredientes,
  productos,
}: {
  inicial: ProductoEditable;
  esNuevo: boolean;
  categorias: Categoria[];
  grupos: GrupoModificadores[];
  ingredientes: Ingrediente[];
  productos: Producto[];
}) {
  const navegar = useNavigate();
  const { puede } = useUsuarioActivo();
  const [p, setP] = useState(inicial);
  const [precioAutorizado, setPrecioAutorizado] = useState(false);
  const [error, setError] = useState<{ texto: string; campo?: 'nombre' } | null>(null);
  const [errorImagen, setErrorImagen] = useState<string | null>(null);
  const [eliminando, setEliminando] = useState(false);
  const editaMenu = puede('crearProductos');
  const editaPrecio = puede('modificarPrecios') || precioAutorizado;
  const cambiar = (cambios: Partial<ProductoEditable>) => {
    setP((x) => ({ ...x, ...cambios }));
    setError(null);
  };
  const categoria = categorias.find((c) => c.id === p.categoriaId);
  const fallar = (texto: string, campo?: 'nombre') => setError({ texto, campo });

  async function elegirImagen(archivo: File | undefined) {
    if (!archivo) return;
    setErrorImagen(null);
    try {
      cambiar({ imagen: await comprimirImagen(archivo) });
    } catch (e) {
      setErrorImagen((e as Error).message);
    }
  }

  async function guardarProducto() {
    const listo = {
      ...p,
      nombre: p.nombre.trim(),
      descripcion: p.descripcion.trim(),
      tamanos: p.tamanos.map((t) => ({ ...t, nombre: t.nombre.trim() })),
      armado: p.armado && {
        ...p.armado,
        permitidos:
          p.armado.permitidos && p.armado.permitidos.filter((id) => ingredientes.some((i) => i.id === id)),
      },
    };
    if (!listo.nombre) return fallar('Escribe el nombre.', 'nombre');
    if (listo.tamanos.some((t) => !t.nombre)) return fallar('Escribe el nombre de cada tamaño.');
    if (listo.armado?.permitidos?.length === 0) return fallar('Elige al menos un ingrediente permitido.');
    if (!listo.categoriaId) return fallar('Elige el grupo.');
    if (esNuevo || listo.categoriaId !== inicial.categoriaId) {
      listo.orden = siguienteOrden(
        productos.filter((x) => x.categoriaId === listo.categoriaId && x.id !== listo.id),
      );
    }
    const r = esquemaProducto.safeParse({ ...listo, actualizadoEn: new Date().toISOString() });
    if (!r.success) return fallar(r.error.issues[0]?.message ?? 'Revisa los datos.');
    await guardar('productos', listo);
    navegar('/menu/productos');
  }

  return (
    <Pantalla
      titulo={esNuevo ? 'Nuevo producto' : p.nombre || 'Producto'}
      detalle={categoria?.nombre}
      acciones={
        <>
          {error && (
            <p role="alert" className="max-w-72 text-right text-etiqueta leading-snug font-bold text-error">
              {error.texto}
            </p>
          )}
          <Link to="/menu/productos" className={`${clasesBoton('secundario')} ${EN_BARRA}`}>
            Cancelar
          </Link>
          <Boton
            type="submit"
            form={ID_FORMULARIO}
            variante="primario"
            className={`${EN_BARRA} min-w-32`}
            disabled={!editaMenu && !editaPrecio}
          >
            Guardar
          </Boton>
        </>
      }
    >
      <form
        id={ID_FORMULARIO}
        noValidate
        className="relative grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_360px]"
        onSubmit={(e) => {
          e.preventDefault();
          void guardarProducto();
        }}
      >
        <div className="flex min-w-0 flex-col gap-3">
          {!editaPrecio && (
            <div className="flex flex-wrap items-center gap-3 rounded-panel bg-superficie px-5 py-3 shadow-anillo">
              <Lock aria-hidden size={18} className="text-secundario" />
              <p className="flex-1 text-secundario">Tu usuario no puede modificar precios.</p>
              <Boton
                tamano="chico"
                onClick={async () =>
                  setPrecioAutorizado(Boolean(await pedirAutorizacion('modificarPrecios')))
                }
              >
                Pedir autorización para cambiar el precio
              </Boton>
            </div>
          )}
          <Panel titulo="Producto">
            <div className="flex flex-col gap-5">
              <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_160px]">
                <Campo
                  etiqueta="Nombre"
                  value={p.nombre}
                  maxLength={40}
                  autoFocus={esNuevo}
                  disabled={!editaMenu}
                  aria-invalid={error?.campo === 'nombre' || undefined}
                  onChange={(e) => cambiar({ nombre: e.target.value })}
                />
                {p.tamanos.length === 0 ? (
                  <CampoDinero
                    etiqueta="Precio"
                    valor={p.precio}
                    disabled={!editaPrecio}
                    alCambiar={(precio) => cambiar({ precio: precio ?? 0 })}
                  />
                ) : (
                  <div className="flex flex-col gap-1">
                    <span className="text-etiqueta font-bold text-secundario">Precio</span>
                    <span className="flex min-h-12 items-center text-secundario">En cada tamaño</span>
                  </div>
                )}
              </div>
              <fieldset className="flex flex-col gap-1.5">
                <legend className="mb-1.5 text-etiqueta font-bold text-secundario">Grupo</legend>
                {categorias.length === 0 ? (
                  <p className="text-secundario">
                    Aún no hay grupos.{' '}
                    <Link to="/menu/categorias" className="font-bold text-tinta underline">
                      Crea uno en Grupos
                    </Link>
                    .
                  </p>
                ) : (
                  <div className="grid grid-cols-[repeat(auto-fill,minmax(128px,1fr))] gap-2">
                    {categorias.map((c) => (
                      <BloqueColor
                        key={c.id}
                        forma="categoria"
                        color={colorDeGrupo(c.color)}
                        titulo={c.nombre}
                        elegido={p.categoriaId === c.id}
                        disabled={!editaMenu}
                        onClick={() => cambiar({ categoriaId: c.id })}
                      />
                    ))}
                  </div>
                )}
              </fieldset>
              <Campo
                etiqueta="Descripción"
                value={p.descripcion}
                maxLength={120}
                placeholder="Opcional"
                disabled={!editaMenu}
                onChange={(e) => cambiar({ descripcion: e.target.value })}
              />
            </div>
          </Panel>
          <TamanosProducto
            tamanos={p.tamanos}
            otrosProductos={productos.filter((x) => x.id !== p.id)}
            conIngredientes={p.armado !== null}
            editaMenu={editaMenu}
            editaPrecio={editaPrecio}
            alCambiar={(tamanos) => cambiar({ tamanos })}
          />
          <ArmadoProducto
            producto={p}
            ingredientes={ingredientes}
            editaMenu={editaMenu}
            editaPrecio={editaPrecio}
            alCambiar={cambiar}
          />
          <OpcionesAdicionales
            grupos={grupos}
            gruposIds={p.gruposIds}
            editaMenu={editaMenu}
            alCambiar={(gruposIds) => cambiar({ gruposIds })}
          />
        </div>

        <div className="flex flex-col gap-3">
          <aside aria-label="Vista previa">
            <Panel titulo="Vista previa" detalle="Así se verá en Orden">
              <div inert aria-hidden className="grid place-items-center rounded-bloque bg-fondo p-5">
                <BloqueColor
                  tabIndex={-1}
                  className="w-full max-w-[210px]"
                  color={colorDeGrupo(categoria?.color)}
                  titulo={p.nombre || 'Producto'}
                  detalle={textoPrecio({ ...p, actualizadoEn: '' })}
                  apagado={!p.disponible}
                />
              </div>
            </Panel>
          </aside>
          <Panel titulo="Venta y cocina" sinRelleno>
            <div className="flex flex-col px-5 py-1 [&>*]:border-b [&>*]:border-divisor [&>*]:py-2 [&>*:last-child]:border-b-0">
              <Interruptor
                etiqueta="Disponible"
                descripcion="Si no, se ve apagado en Orden."
                activo={p.disponible}
                deshabilitado={!editaMenu}
                alCambiar={(disponible) => cambiar({ disponible })}
              />
              <Interruptor
                etiqueta="Va a cocina"
                descripcion="Sale en la comanda. Apágalo si no se prepara (agua embotellada, café en grano)."
                activo={p.vaACocina}
                deshabilitado={!editaMenu}
                alCambiar={(vaACocina) => cambiar({ vaACocina })}
              />
            </div>
          </Panel>
          <Panel titulo="Foto" detalle="Opcional">
            <div className="flex items-center gap-4">
              {p.imagen ? (
                <img
                  src={p.imagen}
                  alt="Imagen del producto"
                  className="size-16 shrink-0 rounded-boton object-cover shadow-anillo"
                />
              ) : (
                <span
                  aria-hidden
                  className="grid size-16 shrink-0 place-items-center rounded-boton bg-fondo text-tenue"
                >
                  <ImageIcon size={24} />
                </span>
              )}
              <div className="flex min-w-0 flex-col items-start gap-1">
                {editaMenu && (
                  <label className={`${clasesBoton('secundario', 'chico')} relative cursor-pointer`}>
                    <ImagePlus aria-hidden size={16} />{' '}
                    {p.imagen ? 'Cambiar imagen' : 'Tomar foto o elegir imagen'}
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) => void elegirImagen(e.target.files?.[0])}
                    />
                  </label>
                )}
                {p.imagen && editaMenu && (
                  <Boton variante="fantasma" tamano="chico" onClick={() => cambiar({ imagen: null })}>
                    Quitar imagen
                  </Boton>
                )}
              </div>
            </div>
            {errorImagen && (
              <p className="mt-3 text-etiqueta text-error" role="alert">
                {errorImagen}
              </p>
            )}
          </Panel>
          {!esNuevo && editaMenu && (
            <Boton variante="peligro" tamano="grande" onClick={() => setEliminando(true)}>
              <Trash aria-hidden size={20} /> Eliminar producto
            </Boton>
          )}
        </div>
      </form>
      {eliminando && (
        <Confirmar
          titulo={`¿Eliminar ${inicial.nombre}?`}
          textoAccion="Eliminar"
          textoCancelar="Conservar"
          alConfirmar={async () => {
            await borrar('productos', inicial.id);
            navegar('/menu/productos');
          }}
          alCancelar={() => setEliminando(false)}
        >
          <p>Las ventas pasadas no cambian: guardan su propia copia del producto.</p>
        </Confirmar>
      )}
    </Pantalla>
  );
}

/** Crear o editar un producto (/menu/productos/nuevo o /menu/productos/:id). */
export function EditarProducto() {
  const { id } = useParams();
  const categorias = useCategorias();
  const grupos = useGruposModificadores();
  const ingredientes = useIngredientes();
  const productos = useProductos();
  const [idNuevo] = useState(() => crypto.randomUUID());
  if (!categorias || !grupos || !ingredientes || !productos) return null;

  const esNuevo = id === 'nuevo';
  const existente = productos.find((p) => p.id === id);
  if (!esNuevo && !existente) {
    return (
      <Pantalla titulo="Producto">
        <Panel>
          <Vacio
            titulo="Este producto ya no existe."
            acciones={
              <Link to="/menu/productos" className={clasesBoton('primario', 'grande')}>
                Ver productos
              </Link>
            }
          >
            Puede que lo hayan eliminado desde otra tablet.
          </Vacio>
        </Panel>
      </Pantalla>
    );
  }
  const inicial: ProductoEditable = existente ?? {
    id: idNuevo,
    nombre: '',
    descripcion: '',
    categoriaId: categorias[0]?.id ?? '',
    precio: 0,
    imagen: null,
    disponible: true,
    orden: 0,
    gruposIds: [],
    tamanos: [],
    armado: null,
    vaACocina: true,
  };
  return (
    <Formulario
      key={inicial.id}
      inicial={inicial}
      esNuevo={esNuevo}
      categorias={categorias}
      grupos={grupos}
      ingredientes={ingredientes}
      productos={productos}
    />
  );
}
