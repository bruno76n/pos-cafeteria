import { useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { Boton, clasesBoton } from '@/componentes/Boton';
import { Panel } from '@/componentes/Panel';
import { EncabezadoPantalla } from '@/componentes/Shell';
import { Tabla, type ColumnaTabla } from '@/componentes/Tabla';
import { useDatosDelRango, usePendientes } from '@/datos/consultas';
import { ventaCuenta } from '@/dominio/caja';
import { NOMBRE_METODO } from '@/dominio/cobro';
import { formatearDinero } from '@/dominio/dinero';
import { ESTADOS_VENTA, METODOS_PAGO } from '@/dominio/esquemas';
import { formatearFecha, formatearHora, type RangoDias } from '@/dominio/fechas';
import {
  cajerosDe,
  filtrarVentas,
  NOMBRE_ESTADO,
  resumenProductos,
  type FiltrosVentas,
} from '@/dominio/historial';
import type { Venta } from '@/dominio/tipos';
import { CampoBusqueda } from '@/componentes/CampoBusqueda';
import { InsigniaEstado, InsigniaPorSubir } from './componentes/Insignias';
import { Selector } from './componentes/Selector';
import { CamposRango, rangoAlDia, SwitchRango } from '@/componentes/RangoFechas';
import { contar } from '@/dominio/textos';
import { TextoCortado } from './componentes/TextoCortado';
import { Vacio } from '@/componentes/Vacio';
import { useFiltrosVentas } from './filtros';
import { PanelVenta } from './PanelVenta';

/** Al abrir una venta desde la lista se guarda en el historial: cerrar el detalle regresa ahí. */
interface EstadoNavegacion {
  desdeLista?: boolean;
}

type DatosRango = NonNullable<ReturnType<typeof useDatosDelRango>>;
const memoria: { clave?: string; datos?: DatosRango } = {};

/**
 * `/ventas` y `/ventas/:id` son rutas distintas, así que la lista se vuelve a montar al elegir una
 * venta: mientras Dexie responde, se muestra la última lectura del mismo rango (no un panel en blanco).
 */
function useDatosConMemoria(rango: RangoDias) {
  const datos = useDatosDelRango(rango);
  const clave = `${rango.desde}|${rango.hasta}`;
  useEffect(() => {
    if (datos) Object.assign(memoria, { clave, datos });
  }, [clave, datos]);
  return datos ?? (memoria.clave === clave ? memoria.datos : undefined);
}

/**
 * Ventas (datos de la tablet): rango, búsqueda por folio y filtros, la Tabla y, con una venta elegida
 * (`/ventas/:id`), su detalle en el panel derecho. En vertical el detalle ocupa el lugar de la lista.
 */
export function Historial({ ventaId }: { ventaId?: string }) {
  const navegar = useNavigate();
  const ubicacion = useLocation();
  const { rango: guardado, filtros, cambiarRango, cambiarFiltros, quitarFiltros } = useFiltrosVentas();
  const rango = rangoAlDia(guardado);
  const datos = useDatosConMemoria(rango.rango);
  const pendientes = usePendientes('ventas');
  const ventas = datos ? filtrarVentas(datos.ventas, filtros) : [];
  const vigentes = ventas.filter(ventaCuenta);
  const canceladas = ventas.length - vigentes.length;
  const variosDias = rango.rango.desde !== rango.rango.hasta;
  const conFiltros = Boolean(filtros.folio.trim() || filtros.metodo || filtros.cajeroId || filtros.estado);
  const desdeLista = Boolean((ubicacion.state as EstadoNavegacion | null)?.desdeLista);

  // Cambiar de venta reemplaza la entrada del historial: "atrás" siempre regresa a la lista.
  const navegacion = { replace: Boolean(ventaId), state: { desdeLista: ventaId ? desdeLista : true } };
  const elegir = (v: Venta) => navegar(`/ventas/${v.id}`, navegacion);
  const cerrar = () => (desdeLista ? navegar(-1) : navegar('/ventas', { replace: true }));

  const columnas: ColumnaTabla<Venta>[] = [
    {
      titulo: 'Folio',
      celda: (v) => (
        <Link
          to={`/ventas/${v.id}`}
          {...navegacion}
          className="cifras font-bold whitespace-nowrap"
          onClick={(e) => e.stopPropagation()}
        >
          {v.folio}
        </Link>
      ),
    },
    {
      titulo: variosDias ? 'Fecha' : 'Hora',
      celda: (v) => (
        <span className="cifras whitespace-nowrap text-secundario">
          {variosDias
            ? `${formatearFecha(v.fecha).slice(0, 5)} ${formatearHora(v.fecha)}`
            : formatearHora(v.fecha)}
        </span>
      ),
    },
    {
      titulo: 'Productos',
      ancho: 'w-full',
      celda: (v) => <TextoCortado texto={resumenProductos(v)} />,
    },
    ...(ventaId
      ? []
      : [
          {
            titulo: 'Pago',
            celda: (v: Venta) => (
              <span className="whitespace-nowrap text-secundario">
                {v.pagos.length ? v.pagos.map((p) => NOMBRE_METODO[p.metodo]).join(' + ') : '—'}
              </span>
            ),
          },
          {
            titulo: 'Cajero',
            celda: (v: Venta) => <span className="whitespace-nowrap text-secundario">{v.cajero.nombre}</span>,
          },
        ]),
    {
      titulo: 'Estado',
      celda: (v) => (
        <span className="flex gap-1">
          <InsigniaEstado estado={v.estado} />
          {pendientes?.has(v.id) && <InsigniaPorSubir />}
        </span>
      ),
    },
    {
      titulo: 'Total',
      alinear: 'derecha',
      celda: (v) => (
        <span
          className={`font-bold whitespace-nowrap ${v.estado === 'cancelada' ? 'text-secundario line-through' : ''}`}
        >
          {formatearDinero(v.total)}
        </span>
      ),
    },
  ];

  const vacio = () => {
    if (conFiltros) {
      return (
        <Vacio
          titulo={
            filtros.folio.trim()
              ? `No hay ventas con el folio “${filtros.folio.trim()}”.`
              : 'No hay ventas con estos filtros.'
          }
          acciones={<Boton onClick={quitarFiltros}>Quitar filtros</Boton>}
        >
          {datos?.ventas.length
            ? `Hay ${contar(datos.ventas.length, 'venta', 'ventas')} en estas fechas.`
            : 'Tampoco hay ventas en estas fechas.'}
        </Vacio>
      );
    }
    if (rango.tipo === 'hoy') {
      return (
        <Vacio
          titulo="Todavía no hay ventas hoy."
          acciones={
            <Link to="/venta" className={clasesBoton('primario', 'grande')}>
              Nueva venta
            </Link>
          }
        >
          Cada cobro aparece aquí con su ticket.
        </Vacio>
      );
    }
    return <Vacio titulo="No hay ventas en estas fechas.">Elige otro rango.</Vacio>;
  };

  return (
    <section className="flex min-h-0 flex-1 flex-col p-4">
      <EncabezadoPantalla
        titulo="Ventas"
        detalle={
          datos && (
            // En el celular no cabe junto al título.
            <span className="max-sm:hidden">
              {contar(vigentes.length, 'venta', 'ventas')} ·{' '}
              {formatearDinero(vigentes.reduce((s, v) => s + v.total, 0))}
              {canceladas > 0 && ` · ${contar(canceladas, 'cancelada', 'canceladas')}`}
            </span>
          )
        }
        acciones={
          <CampoBusqueda
            etiqueta="Buscar folio"
            className="hidden w-56 md:flex"
            valor={filtros.folio}
            alCambiar={(folio) => cambiarFiltros({ folio })}
          />
        }
      />
      <div className="flex min-h-0 flex-1 gap-3">
        <Panel
          etiqueta="Lista de ventas"
          sinRelleno
          className={`min-w-0 flex-1 ${ventaId ? 'max-lg:hidden' : ''}`}
        >
          <div className="flex h-full flex-col">
            <div className="flex flex-wrap items-center gap-2 border-b border-borde p-3">
              <SwitchRango valor={rango} alCambiar={cambiarRango} />
              {rango.tipo === 'personalizado' && (
                <CamposRango valor={rango} alCambiar={cambiarRango} maximoDias={35} compacto />
              )}
              <CampoBusqueda
                etiqueta="Buscar folio"
                className="flex w-full md:hidden"
                valor={filtros.folio}
                alCambiar={(folio) => cambiarFiltros({ folio })}
              />
              <div className="flex flex-wrap gap-2 lg:ml-auto">
                <Selector
                  aria-label="Método de pago"
                  value={filtros.metodo ?? ''}
                  onChange={(e) =>
                    cambiarFiltros({ metodo: (e.target.value || null) as FiltrosVentas['metodo'] })
                  }
                >
                  <option value="">Todos los pagos</option>
                  {METODOS_PAGO.map((m) => (
                    <option key={m} value={m}>
                      {NOMBRE_METODO[m]}
                    </option>
                  ))}
                </Selector>
                <Selector
                  aria-label="Cajero"
                  value={filtros.cajeroId ?? ''}
                  onChange={(e) => cambiarFiltros({ cajeroId: e.target.value || null })}
                >
                  <option value="">Todos los cajeros</option>
                  {cajerosDe(datos?.ventas ?? []).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nombre}
                    </option>
                  ))}
                </Selector>
                <Selector
                  aria-label="Estado"
                  value={filtros.estado ?? ''}
                  onChange={(e) =>
                    cambiarFiltros({ estado: (e.target.value || null) as FiltrosVentas['estado'] })
                  }
                >
                  <option value="">Todos los estados</option>
                  {ESTADOS_VENTA.map((e) => (
                    <option key={e} value={e}>
                      {NOMBRE_ESTADO[e]}
                    </option>
                  ))}
                </Selector>
              </div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto">
              {datos &&
                (ventas.length === 0 ? (
                  vacio()
                ) : (
                  <Tabla
                    etiqueta="Ventas"
                    columnas={columnas}
                    filas={ventas}
                    clave={(v) => v.id}
                    elegida={ventaId}
                    alElegir={elegir}
                  />
                ))}
            </div>
          </div>
        </Panel>
        {ventaId && (
          <PanelVenta
            key={ventaId}
            ventaId={ventaId}
            alCerrar={cerrar}
            className="w-full shrink-0 lg:w-[360px] xl:w-[400px]"
          />
        )}
      </div>
    </section>
  );
}
