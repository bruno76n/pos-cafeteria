import { Link } from 'react-router';
import { Casilla } from '@/componentes/Casilla';
import { Panel } from '@/componentes/Panel';
import { indicacionGrupo, resumenOpciones } from '@/dominio/modificadores';
import { moverEn } from '@/dominio/orden';
import type { GrupoModificadores } from '@/dominio/tipos';
import { BotonesOrden } from './componentes/BotonesOrden';

/**
 * Todos los grupos de opciones (extras y modificadores) con una casilla para asignarlos al
 * producto. Los asignados van primero, en el orden en que salen en la venta, y se suben o bajan.
 */
export function OpcionesAdicionales({
  grupos,
  gruposIds,
  editaMenu,
  alCambiar,
}: {
  grupos: GrupoModificadores[];
  gruposIds: string[];
  editaMenu: boolean;
  alCambiar: (gruposIds: string[]) => void;
}) {
  const asignados = gruposIds.filter((id) => grupos.some((g) => g.id === id));
  const ordenados = [
    ...asignados.map((id) => grupos.find((g) => g.id === id)!),
    ...grupos.filter((g) => !asignados.includes(g.id)),
  ];

  return (
    <Panel
      sinRelleno
      titulo="Opciones adicionales"
      detalle={grupos.length > 0 ? 'Marca las que se ofrecen; salen en la venta en este orden.' : undefined}
    >
      <fieldset>
        <legend className="sr-only">Opciones adicionales</legend>
        {grupos.length === 0 ? (
          <p className="px-5 py-4 text-secundario">
            Aún no hay extras ni modificadores.{' '}
            <Link to="/menu/modificadores" className="font-bold text-tinta underline">
              Créalos en Modificadores
            </Link>
            .
          </p>
        ) : (
          <ul>
            {ordenados.map((g) => {
              const i = asignados.indexOf(g.id);
              return (
                <li
                  key={g.id}
                  className="flex min-h-[52px] items-center gap-2 border-b border-divisor px-5 py-1 last:border-b-0"
                >
                  <Casilla
                    marcada={i >= 0}
                    deshabilitada={!editaMenu}
                    alCambiar={(marcada) =>
                      alCambiar(marcada ? [...asignados, g.id] : asignados.filter((id) => id !== g.id))
                    }
                  >
                    <span className="font-bold">{g.nombre}</span>{' '}
                    <span className="text-secundario">{indicacionGrupo(g)}</span>
                    <span className="block truncate text-etiqueta text-tenue">{resumenOpciones(g)}</span>
                  </Casilla>
                  {editaMenu && i >= 0 && (
                    <BotonesOrden
                      nombre={g.nombre}
                      primero={i === 0}
                      ultimo={i === asignados.length - 1}
                      alMover={(delta) => alCambiar(moverEn(asignados, i, delta))}
                    />
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </fieldset>
    </Panel>
  );
}
