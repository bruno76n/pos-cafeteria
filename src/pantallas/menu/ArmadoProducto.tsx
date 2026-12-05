import { useState } from 'react';
import { Link } from 'react-router';
import { Boton } from '@/componentes/Boton';
import { Campo } from '@/componentes/Campo';
import { CampoDinero } from '@/componentes/CampoDinero';
import { Casilla } from '@/componentes/Casilla';
import { Fila } from '@/componentes/Fila';
import { Interruptor } from '@/componentes/Interruptor';
import { Panel } from '@/componentes/Panel';
import { Switch } from '@/componentes/Switch';
import type { Armado, Ingrediente, Producto } from '@/dominio/tipos';
import { EN_FILA } from './estilos';
import { leerEntero } from './numeros';

const ARMADO_NUEVO: Armado = { incluidos: 0, precioExtra: 0, min: 1, max: null, permitidos: null };
const TODOS = '*';
const SIN_GRUPO = '-';

/**
 * "Se arma con ingredientes": incluidos (por tamaño, en Tamaños, o uno solo aquí), precio del
 * ingrediente extra (pide `editaPrecio`), mínimo, máximo (vacío = sin límite) y los permitidos.
 */
export function ArmadoProducto({
  producto,
  ingredientes,
  editaMenu,
  editaPrecio,
  alCambiar,
}: {
  producto: Pick<Producto, 'tamanos' | 'armado'>;
  ingredientes: Ingrediente[];
  editaMenu: boolean;
  editaPrecio: boolean;
  alCambiar: (cambios: Partial<Pick<Producto, 'armado'>>) => void;
}) {
  const [filtro, setFiltro] = useState(TODOS);
  const { armado, tamanos } = producto;
  const grupos = [...new Set(ingredientes.map((i) => i.grupo ?? SIN_GRUPO))];
  const visibles = ingredientes.filter((i) => filtro === TODOS || (i.grupo ?? SIN_GRUPO) === filtro);

  const encabezado = {
    titulo: 'Se arma con ingredientes',
    detalle: 'Al vender se eligen del catálogo de ingredientes.',
    acciones: (
      <Interruptor
        soloInterruptor
        etiqueta="Se arma con ingredientes"
        activo={armado !== null}
        deshabilitado={!editaMenu}
        alCambiar={(activo) => alCambiar({ armado: activo ? ARMADO_NUEVO : null })}
      />
    ),
  };
  if (!armado) {
    return (
      <Panel {...encabezado}>
        <p className="text-secundario">Actívalo para crepas, baguettes y todo lo que el cliente arma.</p>
      </Panel>
    );
  }

  const cambiar = (cambios: Partial<Armado>) => alCambiar({ armado: { ...armado, ...cambios } });
  const permitidos = (armado.permitidos ?? []).filter((id) => ingredientes.some((i) => i.id === id));
  const alternar = (id: string, marcada: boolean) =>
    cambiar({ permitidos: marcada ? [...permitidos, id] : permitidos.filter((x) => x !== id) });
  const marcarVisibles = (marcar: boolean) => {
    const ids = new Set(visibles.map((i) => i.id));
    const resto = permitidos.filter((id) => !ids.has(id));
    cambiar({ permitidos: marcar ? [...resto, ...ids] : resto });
  };

  return (
    <Panel {...encabezado} sinRelleno>
      <fieldset>
        <legend className="sr-only">Ingredientes</legend>
        <div className="px-5">
          {tamanos.length > 0 ? (
            <Fila etiqueta="Ingredientes incluidos" descripcion="Se escriben en cada tamaño.">
              <span className="text-secundario">
                {tamanos.map((t) => `${t.nombre || 'Tamaño'} ${t.incluidos}`).join(' · ')}
              </span>
            </Fila>
          ) : (
            <Fila etiqueta="Ingredientes incluidos" descripcion="Van sin costo extra.">
              <Campo
                etiqueta="Ingredientes incluidos"
                inputMode="numeric"
                className={`w-24 ${EN_FILA}`}
                value={String(armado.incluidos)}
                disabled={!editaMenu}
                onChange={(e) => cambiar({ incluidos: leerEntero(e.target.value) ?? 0 })}
              />
            </Fila>
          )}
          <Fila etiqueta="Ingrediente extra" descripcion="Precio de cada uno después de los incluidos.">
            <CampoDinero
              etiqueta="Precio por ingrediente extra"
              className={`w-32 ${EN_FILA}`}
              valor={armado.precioExtra}
              disabled={!editaPrecio}
              alCambiar={(precioExtra) => cambiar({ precioExtra: precioExtra ?? 0 })}
            />
          </Fila>
          <Fila etiqueta="Mínimo y máximo" descripcion="Sin máximo, se eligen los que quiera.">
            <Campo
              etiqueta="Mínimo"
              inputMode="numeric"
              className={`w-20 ${EN_FILA}`}
              value={String(armado.min)}
              disabled={!editaMenu}
              onChange={(e) => cambiar({ min: leerEntero(e.target.value) ?? 0 })}
            />
            <span aria-hidden className="text-secundario">
              a
            </span>
            <Campo
              etiqueta="Máximo"
              inputMode="numeric"
              className={`w-28 ${EN_FILA}`}
              placeholder="Sin límite"
              value={armado.max === null ? '' : String(armado.max)}
              disabled={!editaMenu}
              onChange={(e) => cambiar({ max: leerEntero(e.target.value) || null })}
            />
          </Fila>
          {ingredientes.length === 0 ? (
            <Fila
              etiqueta="Permitidos"
              descripcion={
                <>
                  Aún no hay ingredientes.{' '}
                  <Link to="/menu/ingredientes" className="font-bold text-tinta underline">
                    Agrégalos en Ingredientes
                  </Link>
                  .
                </>
              }
            />
          ) : (
            <Fila
              etiqueta="Permitidos"
              descripcion={
                armado.permitidos === null
                  ? `Todos los del catálogo (${ingredientes.length}).`
                  : `${permitidos.length} de ${ingredientes.length}.`
              }
            >
              <Switch
                etiqueta="Ingredientes permitidos"
                valor={armado.permitidos === null ? 'todos' : 'eleccion'}
                alCambiar={(v) => editaMenu && cambiar({ permitidos: v === 'todos' ? null : [] })}
                opciones={[
                  { valor: 'todos', texto: 'Todos' },
                  { valor: 'eleccion', texto: 'Elegir' },
                ]}
              />
            </Fila>
          )}
        </div>
        {armado.permitidos !== null && ingredientes.length > 0 && (
          <div className="flex flex-col gap-3 border-t border-divisor px-5 py-4">
            {grupos.length > 1 && (
              <Switch
                etiqueta="Grupo de ingredientes"
                className="self-start"
                valor={filtro}
                alCambiar={setFiltro}
                opciones={[
                  { valor: TODOS, texto: 'Todos los grupos' },
                  ...grupos.map((g) => ({ valor: g, texto: g === SIN_GRUPO ? 'Sin grupo' : g })),
                ]}
              />
            )}
            <div className="grid grid-cols-[repeat(auto-fill,minmax(170px,1fr))] gap-x-4">
              {visibles.map((i) => (
                <Casilla
                  key={i.id}
                  marcada={permitidos.includes(i.id)}
                  deshabilitada={!editaMenu}
                  alCambiar={(marcada) => alternar(i.id, marcada)}
                >
                  {i.nombre}
                </Casilla>
              ))}
            </div>
            {editaMenu && (
              <div className="flex flex-wrap items-center gap-2">
                <Boton tamano="chico" onClick={() => marcarVisibles(true)}>
                  Marcar todos
                </Boton>
                <Boton variante="fantasma" tamano="chico" onClick={() => marcarVisibles(false)}>
                  Quitar todos
                </Boton>
                <span className="ml-auto text-etiqueta font-bold text-secundario">
                  {permitidos.length} {permitidos.length === 1 ? 'permitido' : 'permitidos'}
                </span>
              </div>
            )}
          </div>
        )}
      </fieldset>
    </Panel>
  );
}
