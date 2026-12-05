import { Copy, Plus, X } from 'lucide-react';
import { useState } from 'react';
import { Boton } from '@/componentes/Boton';
import { clasesEntrada } from '@/componentes/Campo';
import { CampoDinero } from '@/componentes/CampoDinero';
import { Hoja } from '@/componentes/Hoja';
import { Panel } from '@/componentes/Panel';
import { formatearDineroCorto } from '@/dominio/dinero';
import { moverEn } from '@/dominio/orden';
import type { Producto, Tamano } from '@/dominio/tipos';
import { BotonesOrden } from './componentes/BotonesOrden';
import { BotonIcono } from './componentes/BotonIcono';
import { ListaTabla, type ColumnaLista } from './componentes/ListaTabla';
import { EN_FILA } from './estilos';
import { leerEntero } from './numeros';

const tamanoNuevo = (): Tamano => ({ id: crypto.randomUUID(), nombre: '', precio: 0, incluidos: 0 });

/**
 * Tamaños propios del producto: nombre libre, precio y (si se arma con ingredientes) cuántos
 * incluye, en orden (el primero viene elegido en la venta). Agregar, quitar, copiar y cambiar
 * precios pide `editaPrecio`.
 */
export function TamanosProducto({
  tamanos,
  otrosProductos,
  conIngredientes,
  editaMenu,
  editaPrecio,
  alCambiar,
}: {
  tamanos: Tamano[];
  /** Productos de los que se pueden copiar tamaños. */
  otrosProductos: Producto[];
  /** El producto se arma con ingredientes: cada tamaño dice cuántos incluye. */
  conIngredientes: boolean;
  editaMenu: boolean;
  editaPrecio: boolean;
  alCambiar: (tamanos: Tamano[]) => void;
}) {
  const [copiando, setCopiando] = useState(false);
  const conTamanos = otrosProductos.filter((p) => p.tamanos.length > 0);
  const cambiar = (id: string, cambios: Partial<Tamano>) =>
    alCambiar(tamanos.map((t) => (t.id === id ? { ...t, ...cambios } : t)));

  const columnas: ColumnaLista<Tamano>[] = [
    {
      titulo: 'Tamaño',
      ancho: 'minmax(0,1fr)',
      celda: (t, i) => (
        <input
          aria-label={`Nombre del tamaño ${i + 1}`}
          className={clasesEntrada}
          value={t.nombre}
          maxLength={20}
          placeholder="Chica, Grande, 12 oz…"
          disabled={!editaMenu}
          onChange={(e) => cambiar(t.id, { nombre: e.target.value })}
        />
      ),
    },
    {
      titulo: 'Precio',
      ancho: '128px',
      celda: (t, i) => (
        <CampoDinero
          etiqueta={`Precio del tamaño ${i + 1}`}
          className={EN_FILA}
          valor={t.precio}
          disabled={!editaPrecio}
          alCambiar={(precio) => cambiar(t.id, { precio: precio ?? 0 })}
        />
      ),
    },
    ...(conIngredientes
      ? [
          {
            titulo: 'Incluye',
            ancho: '96px',
            celda: (t: Tamano) => (
              <input
                aria-label={`Incluidos en ${t.nombre || 'el tamaño'}`}
                inputMode="numeric"
                className={`${clasesEntrada} cifras`}
                value={String(t.incluidos)}
                disabled={!editaMenu}
                onChange={(e) => cambiar(t.id, { incluidos: leerEntero(e.target.value) ?? 0 })}
              />
            ),
          },
        ]
      : []),
    ...(editaMenu
      ? [
          {
            ancho: '88px',
            celda: (_: Tamano, i: number) => (
              <BotonesOrden
                nombre={`el tamaño ${i + 1}`}
                primero={i === 0}
                ultimo={i === tamanos.length - 1}
                alMover={(delta) => alCambiar(moverEn(tamanos, i, delta))}
              />
            ),
          },
        ]
      : []),
    ...(editaPrecio
      ? [
          {
            ancho: '44px',
            celda: (t: Tamano, i: number) => (
              <BotonIcono
                etiqueta={`Quitar el tamaño ${i + 1}`}
                onClick={() => alCambiar(tamanos.filter((x) => x.id !== t.id))}
              >
                <X aria-hidden size={22} strokeWidth={2} />
              </BotonIcono>
            ),
          },
        ]
      : []),
  ];

  return (
    <Panel
      sinRelleno
      titulo="Tamaños"
      detalle={tamanos.length > 0 ? 'El primero viene elegido en la venta.' : undefined}
      acciones={
        editaPrecio && (
          <>
            {conTamanos.length > 0 && (
              <Boton variante="fantasma" tamano="chico" onClick={() => setCopiando(true)}>
                <Copy aria-hidden size={16} /> Copiar tamaños de…
              </Boton>
            )}
            <Boton tamano="chico" onClick={() => alCambiar([...tamanos, tamanoNuevo()])}>
              <Plus aria-hidden size={16} /> Agregar tamaño
            </Boton>
          </>
        )
      }
    >
      <ListaTabla
        etiqueta="Tamaños"
        columnas={columnas}
        filas={tamanos}
        clave={(t) => t.id}
        anchoMinimo={480}
        vacio={<p className="px-5 py-4 text-secundario">Sin tamaños: se vende al precio base.</p>}
      />
      {copiando && (
        <Hoja titulo="Copiar tamaños de…" centrada ancho="max-w-lg" alCerrar={() => setCopiando(false)}>
          <ul className="flex flex-col">
            {conTamanos.map((p) => (
              <li key={p.id} className="border-b border-divisor last:border-b-0">
                <button
                  type="button"
                  className="flex min-h-14 w-full flex-col justify-center rounded-boton px-2 py-2 text-left active:bg-fondo"
                  onClick={() => {
                    alCambiar(p.tamanos.map((t) => ({ ...t, id: crypto.randomUUID() })));
                    setCopiando(false);
                  }}
                >
                  <span className="font-bold">{p.nombre}</span>
                  <span className="cifras text-etiqueta text-secundario">
                    {p.tamanos.map((t) => `${t.nombre} ${formatearDineroCorto(t.precio)}`).join(' · ')}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </Hoja>
      )}
    </Panel>
  );
}
