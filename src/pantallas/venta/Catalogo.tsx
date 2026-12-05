import { Search, Star, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { BloqueColor } from '@/componentes/BloqueColor';
import { textoPrecio } from '@/dominio/personalizacion';
import { coincide } from '@/dominio/texto';
import type { Categoria, Producto } from '@/dominio/tipos';
import { COLOR_FAVORITOS, colorDeGrupo } from '@/estilos/paleta';

const FAVORITOS = 'favoritos';

/** "Desde $55.00" con "Desde" más chico, como en la dirección B (el texto sigue siendo "Desde $55.00"). */
function Precio({ producto }: { producto: Producto }) {
  if (!producto.disponible) return <>No disponible</>;
  const texto = textoPrecio(producto);
  if (!texto.startsWith('Desde ')) return <>{texto}</>;
  return (
    <>
      <span className="text-[12px] font-semibold">Desde </span>
      {texto.slice('Desde '.length)}
    </>
  );
}

/**
 * Producto como bloque de 120 px con el color de su grupo: nombre, precio ("Desde $55.00" si tiene
 * tamaños), cuántos hay en la cuenta e imagen chica si la tiene. Apagado si no está disponible.
 * `alMantener` (pulsación larga) en lugar de agregar. `color` es el que guarda el grupo.
 */
export function BotonProducto({
  producto,
  color,
  contador,
  alTocar,
  alMantener,
}: {
  producto: Producto;
  color: string | null | undefined;
  contador?: number;
  alTocar: () => void;
  alMantener?: () => void;
}) {
  return (
    <BloqueColor
      color={colorDeGrupo(color)}
      titulo={
        <>
          {producto.nombre}
          {producto.imagen && (
            <img
              src={producto.imagen}
              alt=""
              className="absolute right-3 bottom-3 size-11 rounded-[10px] object-cover"
            />
          )}
        </>
      }
      detalle={<Precio producto={producto} />}
      contador={contador}
      apagado={!producto.disponible}
      alMantener={alMantener}
      onClick={alTocar}
      className="w-full min-w-0 [-webkit-touch-callout:none]"
    />
  );
}

/**
 * Categorías en bloques de color (5 por fila; Favoritos primero si hay ventas), buscador sin
 * acentos y cuadrícula de productos de 4 columnas con el color de su grupo.
 */
export function Catalogo({
  categorias,
  productos,
  favoritos,
  enCuenta,
  alTocarProducto,
  alMantenerProducto,
}: {
  categorias: Categoria[];
  productos: Producto[];
  /** Los más vendidos (vacío: no se muestra Favoritos). */
  favoritos: Producto[];
  /** Piezas de cada producto en la cuenta activa (enviadas y por enviar). */
  enCuenta: Map<string, number>;
  alTocarProducto: (producto: Producto) => void;
  /** Pulsación larga: marcar disponible / no disponible. */
  alMantenerProducto?: (producto: Producto) => void;
}) {
  const activas = useMemo(() => categorias.filter((c) => c.activa), [categorias]);
  const porId = useMemo(() => new Map(activas.map((c) => [c.id, c])), [activas]);
  const deFavoritos = useMemo(() => favoritos.filter((p) => porId.has(p.categoriaId)), [favoritos, porId]);
  const [elegida, setElegida] = useState<string | null>(null);
  const [buscando, setBuscando] = useState(false);
  const [busqueda, setBusqueda] = useState('');
  const pestanas = [
    ...(deFavoritos.length > 0 ? [{ id: FAVORITOS, nombre: 'Favoritos', color: COLOR_FAVORITOS }] : []),
    ...activas.map((c) => ({ id: c.id, nombre: c.nombre, color: colorDeGrupo(c.color) })),
  ];
  const categoriaId = pestanas.some((c) => c.id === elegida) ? elegida : (pestanas[0]?.id ?? null);
  const texto = buscando ? busqueda.trim() : '';

  const visibles = useMemo(() => {
    if (texto) {
      return productos
        .filter((p) => porId.has(p.categoriaId) && coincide(p.nombre, texto))
        .sort(
          (a, b) => porId.get(a.categoriaId)!.orden - porId.get(b.categoriaId)!.orden || a.orden - b.orden,
        );
    }
    if (categoriaId === FAVORITOS) return deFavoritos;
    return productos.filter((p) => p.categoriaId === categoriaId && porId.has(p.categoriaId));
  }, [productos, porId, texto, categoriaId, deFavoritos]);

  const cerrarBusqueda = () => {
    setBuscando(false);
    setBusqueda('');
  };

  return (
    <section
      aria-label="Productos"
      className="@container flex min-h-0 min-w-0 flex-1 flex-col gap-3 p-4 portrait:pb-3"
    >
      <div className="flex shrink-0 items-start gap-2">
        {buscando ? (
          <label className="relative flex min-w-0 flex-1 items-center">
            <Search aria-hidden size={20} className="pointer-events-none absolute left-4 text-secundario" />
            <input
              type="search"
              aria-label="Buscar producto"
              placeholder="Buscar producto…"
              autoFocus
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              onKeyDown={(e) => e.key === 'Escape' && cerrarBusqueda()}
              className="h-14 w-full rounded-bloque bg-superficie pr-4 pl-12 text-producto font-semibold shadow-anillo placeholder:font-normal placeholder:text-tenue focus:shadow-[inset_0_0_0_2px_var(--color-tinta)] focus:outline-none [&::-webkit-search-cancel-button]:hidden"
            />
          </label>
        ) : (
          <div
            role="tablist"
            aria-label="Categorías"
            className="grid min-w-0 flex-1 grid-cols-3 gap-2 @md:grid-cols-4 @lg:grid-cols-5"
          >
            {pestanas.map((c) => (
              <BloqueColor
                key={c.id}
                forma="categoria"
                role="tab"
                aria-selected={c.id === categoriaId}
                aria-pressed={undefined}
                color={c.color}
                icono={c.id === FAVORITOS ? <Star aria-hidden size={18} strokeWidth={2.2} /> : undefined}
                titulo={<span className="line-clamp-2 leading-tight">{c.nombre}</span>}
                elegido={c.id === categoriaId}
                onClick={() => setElegida(c.id)}
                className="min-w-0"
              />
            ))}
          </div>
        )}
        <button
          type="button"
          aria-label={buscando ? 'Cerrar búsqueda' : 'Buscar producto'}
          onClick={() => (buscando ? cerrarBusqueda() : setBuscando(true))}
          className="grid size-14 shrink-0 place-items-center rounded-bloque bg-superficie text-tinta shadow-anillo transition-transform duration-100 active:scale-[0.98] active:bg-fondo"
        >
          {buscando ? <X aria-hidden size={22} /> : <Search aria-hidden size={22} />}
        </button>
      </div>

      <div className="-mx-1 -mb-1 min-h-0 flex-1 overflow-y-auto px-1 pb-1">
        {visibles.length > 0 ? (
          <div className="grid auto-rows-[120px] grid-cols-2 gap-2.5 @md:grid-cols-3 @2xl:grid-cols-4">
            {visibles.map((p) => (
              <BotonProducto
                key={p.id}
                producto={p}
                color={porId.get(p.categoriaId)?.color}
                contador={enCuenta.get(p.id)}
                alTocar={() => alTocarProducto(p)}
                alMantener={alMantenerProducto && (() => alMantenerProducto(p))}
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-1 px-6 py-12 text-center">
            <p className="font-bold">{texto ? 'Sin resultados' : 'Sin productos'}</p>
            <p className="text-secundario">
              {texto ? `No hay productos que digan «${texto}».` : 'Aún no hay productos en esta categoría.'}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
