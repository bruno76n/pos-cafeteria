import { Check } from 'lucide-react';
import { Fragment, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { BloqueColor } from '@/componentes/BloqueColor';
import { Boton } from '@/componentes/Boton';
import { clasesEntrada } from '@/componentes/Campo';
import { Insignia, type TonoInsignia } from '@/componentes/Insignia';
import { crearLinea, type LineaCarrito } from '@/dominio/carrito';
import { formatearDinero } from '@/dominio/dinero';
import {
  alternarOpcion,
  gruposDelProducto,
  indicacionGrupo,
  puedeAgregarOpcion,
  seleccionPorDefecto,
  validarSeleccion,
  type Seleccion,
} from '@/dominio/modificadores';
import {
  alternarIngrediente,
  contadorIngredientes,
  detalleLinea,
  incluidosDe,
  indicacionIngredientes,
  ingredientesDelProducto,
  puedeAgregarIngrediente,
  tamanoDe,
  tamanoInicial,
  validarEleccion,
} from '@/dominio/personalizacion';
import type { Categoria, GrupoModificadores, Ingrediente, Producto } from '@/dominio/tipos';
import { colorDeGrupo, type ColorGrupo } from '@/estilos/paleta';
import { SelectorCantidad } from './componentes/SelectorCantidad';

/** Ingredientes agrupados por su grupo, en el orden del catálogo. */
function porGrupo(ingredientes: Ingrediente[]): [string | null, Ingrediente[]][] {
  const grupos = new Map<string | null, Ingrediente[]>();
  for (const i of ingredientes) grupos.set(i.grupo, [...(grupos.get(i.grupo) ?? []), i]);
  return [...grupos];
}

/** "Tamaño, ingredientes y opciones". */
function subtitulo(partes: string[]): string {
  const texto =
    partes.length > 1
      ? `${partes.slice(0, -1).join(', ')} y ${partes[partes.length - 1]}`
      : (partes[0] ?? '');
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/** "(elige de 1 a 3)" → "Elige de 1 a 3". */
const requisitoDe = (grupo: GrupoModificadores) => {
  const t = indicacionGrupo(grupo).replace(/[()]/g, '');
  return t.charAt(0).toUpperCase() + t.slice(1);
};

/** Círculo de elección dentro del bloque, con los colores del grupo (se lee igual en tema oscuro). */
function Marca({ elegida, color }: { elegida: boolean; color: ColorGrupo }) {
  return (
    <span
      aria-hidden
      style={
        elegida
          ? { background: color.texto, color: color.fondo }
          : { boxShadow: `inset 0 0 0 2px ${color.texto}`, opacity: 0.45 }
      }
      className="grid size-5 shrink-0 place-items-center rounded-full"
    >
      {elegida && <Check size={13} strokeWidth={3.2} />}
    </span>
  );
}

function Opcion({
  titulo,
  detalle,
  elegida,
  color,
  disabled,
  alTocar,
}: {
  titulo: string;
  detalle?: string | null;
  elegida: boolean;
  color: ColorGrupo;
  disabled?: boolean;
  alTocar: () => void;
}) {
  return (
    <BloqueColor
      forma="opcion"
      color={color}
      icono={<Marca elegida={elegida} color={color} />}
      titulo={
        // El precio va debajo del nombre: a la derecha no cabe con nombres largos ("Deslactosada").
        <span className="flex flex-col">
          <span>{titulo}</span>
          {detalle && <span className="cifras text-[12.5px] font-semibold opacity-85">{detalle}</span>}
        </span>
      }
      elegido={elegida}
      disabled={disabled}
      onClick={alTocar}
      className="min-w-0 py-2 leading-tight"
    />
  );
}

/** Una columna de opciones: título, requisito ("Elige 1", "Mínimo 1") y lo que haga falta explicar. */
function Seccion({
  titulo,
  requisito,
  extra,
  info,
  className = '',
  children,
}: {
  titulo: string;
  requisito?: { texto: string; tono: TonoInsignia } | null;
  extra?: ReactNode;
  info?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={id} className={`flex min-w-0 flex-col gap-3 px-5 py-4 ${className}`}>
      <div className="flex min-h-7 flex-wrap items-center gap-x-2.5 gap-y-1">
        <h3 id={id} className="text-producto font-extrabold">
          {titulo}
        </h3>
        {requisito && <Insignia tono={requisito.tono}>{requisito.texto}</Insignia>}
        {extra && <span className="ml-auto">{extra}</span>}
      </div>
      {info && <p className="-mt-1.5 text-etiqueta text-secundario">{info}</p>}
      {children}
    </div>
  );
}

// Opciones: 2 por renglón en las columnas anchas (desde 768 px) y 2–3 con las secciones apiladas.
const REJILLA = 'grid grid-cols-2 gap-2 @md:grid-cols-3 @3xl:grid-cols-2';

/** Alto aproximado de una sección (para repartirlas en dos columnas parejas). */
const pesoSeccion = (opciones: number, extras = 0) => 56 + extras + Math.ceil(opciones / 2) * 64;

/** Reparte las secciones, en orden, en dos columnas con la altura más pareja posible. */
function enDosColumnas<T extends { peso: number }>(secciones: T[]): [T[], T[]] {
  const total = secciones.reduce((n, s) => n + s.peso, 0);
  let corte = secciones.length;
  let mejor = total;
  let acumulado = 0;
  for (let i = 0; i <= secciones.length; i++) {
    const alto = Math.max(acumulado, total - acumulado);
    if (alto < mejor) {
      mejor = alto;
      corte = i;
    }
    acumulado += secciones[i]?.peso ?? 0;
  }
  return [secciones.slice(0, corte), secciones.slice(corte)];
}

/**
 * Opciones de producto (ocupa el lugar del catálogo; la cuenta sigue a la derecha): columna de
 * tamaño y, a su lado, ingredientes ("Incluye 2", +$ por extra, mínimo), opciones adicionales y
 * nota. Abajo, cantidad, lo elegido y "Agregar a la cuenta $85.00" (o lo que falta por elegir).
 * Es un diálogo no modal: Escape o "Cancelar" lo cierran.
 */
export function HojaPersonalizacion({
  producto,
  categoria,
  grupos,
  ingredientes,
  linea,
  alTerminar,
  alCerrar,
}: {
  producto: Producto;
  categoria: Categoria | undefined;
  grupos: GrupoModificadores[];
  ingredientes: Ingrediente[];
  /** Línea a editar (reabre las opciones con lo que tenía). */
  linea?: LineaCarrito;
  alTerminar: (linea: LineaCarrito) => void;
  alCerrar: () => void;
}) {
  const delProducto = gruposDelProducto(producto, grupos);
  const posibles = ingredientesDelProducto(producto, ingredientes);
  const [tamanoId, setTamanoId] = useState(() => linea?.tamanoId ?? tamanoInicial(producto));
  const [ingredientesIds, setIngredientesIds] = useState(() => linea?.ingredientesIds ?? []);
  const [seleccion, setSeleccion] = useState<Seleccion>(
    () => linea?.seleccion ?? seleccionPorDefecto(delProducto),
  );
  const [nota, setNota] = useState(linea?.nota ?? '');
  const [cantidad, setCantidad] = useState(linea?.cantidad ?? 1);
  const idTitulo = useId();
  const dialogo = useRef<HTMLElement>(null);

  // Foco al abrir y de regreso a donde estaba al cerrar.
  useEffect(() => {
    const previo = document.activeElement as HTMLElement | null;
    dialogo.current?.focus({ preventScroll: true });
    return () => previo?.focus?.({ preventScroll: true });
  }, []);

  const color = colorDeGrupo(categoria?.color);
  const eleccion = { tamanoId, ingredientesIds, seleccion };
  const errores = validarEleccion(producto, { grupos, ingredientes }, eleccion);
  const erroresGrupo = validarSeleccion(delProducto, seleccion);
  const nueva = crearLinea({ producto, categoria, grupos, ingredientes, eleccion, cantidad, nota });
  const armado = producto.armado;
  const incluidos = incluidosDe(producto, tamanoId);
  const lleno = !puedeAgregarIngrediente(producto, ingredientesIds);
  const tamano = tamanoDe(producto, tamanoId);
  const resumen = [tamano?.nombre, detalleLinea(nueva)].filter(Boolean).join(' · ');
  const partes = [
    ...(producto.tamanos.length > 0 ? ['tamaño'] : []),
    ...(armado ? ['ingredientes'] : []),
    ...(delProducto.length > 0 ? ['opciones'] : []),
  ];

  const secciones: { clave: string; peso: number; nodo: ReactNode }[] = [];
  if (producto.tamanos.length > 0) {
    secciones.push({
      clave: 'tamano',
      peso: pesoSeccion(producto.tamanos.length),
      nodo: (
        <Seccion titulo="Tamaño" requisito={{ texto: 'Elige 1', tono: tamano ? 'exito' : 'aviso' }}>
          <div className={REJILLA}>
            {producto.tamanos.map((t) => (
              <Opcion
                key={t.id}
                titulo={t.nombre}
                detalle={formatearDinero(t.precio)}
                elegida={t.id === tamanoId}
                color={color}
                alTocar={() => setTamanoId(t.id)}
              />
            ))}
          </div>
        </Seccion>
      ),
    });
  }
  if (armado) {
    const porGrupos = porGrupo(posibles);
    secciones.push({
      clave: 'ingredientes',
      peso: 24 + porGrupos.reduce((n, [g, lista]) => n + (g ? 28 : 0) + Math.ceil(lista.length / 2) * 64, 56),
      nodo: (
        <Seccion
          titulo="Ingredientes"
          requisito={
            armado.min > 0
              ? {
                  texto: `Mínimo ${armado.min}`,
                  tono: ingredientesIds.length >= armado.min ? 'exito' : 'aviso',
                }
              : null
          }
          extra={
            <span className="cifras text-etiqueta font-bold" aria-live="polite">
              {contadorIngredientes(ingredientesIds.length, incluidos)}
            </span>
          }
          info={indicacionIngredientes(producto, tamanoId) || null}
        >
          {posibles.length === 0 && <p className="text-secundario">No hay ingredientes para elegir.</p>}
          {porGrupos.map(([grupo, lista]) => (
            <div key={grupo ?? ''} className="flex flex-col gap-2">
              {grupo && <p className="text-etiqueta font-bold text-tenue">{grupo}</p>}
              <div className={REJILLA}>
                {lista.map((i) => {
                  const posicion = ingredientesIds.indexOf(i.id);
                  const elegido = posicion >= 0;
                  const esExtra = elegido && posicion >= incluidos && armado.precioExtra > 0;
                  return (
                    <Opcion
                      key={i.id}
                      titulo={i.nombre}
                      detalle={
                        !i.disponible
                          ? 'No disponible'
                          : esExtra
                            ? `+${formatearDinero(armado.precioExtra)}`
                            : null
                      }
                      elegida={elegido}
                      color={color}
                      disabled={!i.disponible || (lleno && !elegido)}
                      alTocar={() =>
                        setIngredientesIds((ids) => alternarIngrediente(producto, ingredientes, ids, i.id))
                      }
                    />
                  );
                })}
              </div>
            </div>
          ))}
        </Seccion>
      ),
    });
  }
  for (const g of delProducto) {
    const elegidas = seleccion[g.id] ?? [];
    const completo = !puedeAgregarOpcion(g, seleccion);
    const obligatorio = g.obligatorio || g.min > 0;
    const valido = !erroresGrupo.some((e) => e.grupoId === g.id);
    secciones.push({
      clave: g.id,
      peso: pesoSeccion(g.opciones.length),
      nodo: (
        <Seccion
          titulo={g.nombre}
          requisito={{ texto: requisitoDe(g), tono: obligatorio ? (valido ? 'exito' : 'aviso') : 'neutro' }}
        >
          <div className={REJILLA}>
            {g.opciones.map((o) => {
              const elegida = elegidas.includes(o.id);
              return (
                <Opcion
                  key={o.id}
                  titulo={o.nombre}
                  detalle={
                    !o.disponible
                      ? 'No disponible'
                      : o.precioExtra > 0
                        ? `+${formatearDinero(o.precioExtra)}`
                        : null
                  }
                  elegida={elegida}
                  color={color}
                  disabled={!o.disponible || (completo && !elegida)}
                  alTocar={() => setSeleccion((s) => alternarOpcion(g, s, o.id))}
                />
              );
            })}
          </div>
        </Seccion>
      ),
    });
  }
  secciones.push({
    clave: 'nota',
    peso: 112,
    nodo: (
      <Seccion titulo="Nota" extra={<span className="text-etiqueta text-tenue">Opcional</span>}>
        <input
          aria-label="Nota"
          className={clasesEntrada}
          value={nota}
          maxLength={120}
          placeholder="Sin espuma, extra caliente…"
          onChange={(e) => setNota(e.target.value)}
        />
      </Seccion>
    ),
  });
  const columnas = enDosColumnas(secciones).filter((c) => c.length > 0);

  return (
    <section
      ref={dialogo}
      role="dialog"
      aria-labelledby={idTitulo}
      tabIndex={-1}
      onKeyDown={(e) => {
        if (e.key === 'Escape') alCerrar();
      }}
      className="@container flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-panel bg-superficie shadow-anillo focus:outline-none"
    >
      <header className="flex shrink-0 items-center gap-3 border-b border-borde px-5 py-3">
        <div className="min-w-0 flex-1">
          <h2 id={idTitulo} className="truncate text-seccion font-extrabold">
            {producto.nombre}
          </h2>
          {partes.length > 0 && <p className="truncate text-etiqueta text-secundario">{subtitulo(partes)}</p>}
        </div>
        <Boton onClick={alCerrar}>Cancelar</Boton>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="grid @3xl:grid-cols-2">
          {columnas.map((columna, i) => (
            <div
              key={i}
              className={`flex min-w-0 flex-col divide-y divide-divisor ${i > 0 ? 'border-t border-divisor @3xl:border-t-0 @3xl:border-l' : ''}`}
            >
              {columna.map((s) => (
                <Fragment key={s.clave}>{s.nodo}</Fragment>
              ))}
            </div>
          ))}
        </div>
      </div>

      <footer className="flex shrink-0 flex-wrap items-center gap-3 border-t border-borde px-5 py-3">
        <SelectorCantidad valor={cantidad} alCambiar={setCantidad} />
        <p className="hidden min-w-0 flex-1 truncate text-etiqueta text-secundario @xl:block">{resumen}</p>
        <Boton
          variante="primario"
          tamano="enorme"
          className={`ml-auto min-w-64 @max-md:flex-1 ${errores.length > 0 ? '' : 'justify-between! gap-6!'}`}
          disabled={errores.length > 0}
          onClick={() => alTerminar(nueva)}
        >
          {errores[0] ?? (
            <>
              <span>{linea ? 'Guardar cambios' : 'Agregar a la cuenta'}</span>{' '}
              <span className="cifras">{formatearDinero(nueva.importe)}</span>
            </>
          )}
        </Boton>
      </footer>
    </section>
  );
}
