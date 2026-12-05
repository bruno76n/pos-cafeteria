import { Link, useNavigate } from 'react-router';
import { Panel } from '@/componentes/Panel';
import { EncabezadoPantalla } from '@/componentes/Shell';
import { Tabla, type ColumnaTabla } from '@/componentes/Tabla';
import { useDatosDelRango } from '@/datos/consultas';
import { NOMBRE_METODO } from '@/dominio/cobro';
import { formatearDinero } from '@/dominio/dinero';
import { formatearFechaHora, formatearHora } from '@/dominio/fechas';
import type { Devolucion } from '@/dominio/tipos';
import { CamposRango, rangoAlDia, SwitchRango } from '@/componentes/RangoFechas';
import { contar } from '@/dominio/textos';
import { TextoCortado } from './componentes/TextoCortado';
import { Vacio } from '@/componentes/Vacio';
import { useFiltrosVentas } from './filtros';

/** Devoluciones por fecha; cada una lleva a su venta original. */
export function Devoluciones() {
  const navegar = useNavigate();
  const { rangoDevoluciones, cambiarRangoDevoluciones } = useFiltrosVentas();
  const rango = rangoAlDia(rangoDevoluciones);
  const datos = useDatosDelRango(rango.rango);
  const devoluciones = [...(datos?.devoluciones ?? [])].sort((a, b) => b.fecha.localeCompare(a.fecha));
  const total = devoluciones.reduce((s, d) => s + d.monto, 0);
  const variosDias = rango.rango.desde !== rango.rango.hasta;

  const columnas: ColumnaTabla<Devolucion>[] = [
    {
      titulo: variosDias ? 'Fecha' : 'Hora',
      celda: (d) => (
        <span className="cifras whitespace-nowrap text-secundario">
          {variosDias ? formatearFechaHora(d.fecha) : formatearHora(d.fecha)}
        </span>
      ),
    },
    {
      titulo: 'Venta',
      celda: (d) => (
        <Link
          to={`/ventas/${d.ventaId}`}
          className="cifras font-bold whitespace-nowrap"
          onClick={(e) => e.stopPropagation()}
        >
          {d.folioVenta}
        </Link>
      ),
    },
    {
      titulo: 'Motivo',
      ancho: 'w-full',
      celda: (d) => <TextoCortado texto={d.motivo} />,
    },
    {
      titulo: 'Reembolso en',
      celda: (d) => <span className="whitespace-nowrap">{NOMBRE_METODO[d.metodo]}</span>,
    },
    {
      titulo: 'Usuario',
      celda: (d) => (
        <span className="flex flex-col whitespace-nowrap">
          <span className="text-secundario">{d.usuario.nombre}</span>
          {d.autorizadoPor && (
            <span className="text-etiqueta text-tenue">Autorizó {d.autorizadoPor.nombre}</span>
          )}
        </span>
      ),
    },
    {
      titulo: 'Monto',
      alinear: 'derecha',
      celda: (d) => <span className="font-bold whitespace-nowrap">{formatearDinero(d.monto)}</span>,
    },
  ];

  return (
    <section className="flex min-h-0 flex-1 flex-col p-4">
      <EncabezadoPantalla
        titulo="Devoluciones"
        detalle={
          datos && (
            <span className="max-sm:hidden">
              {contar(devoluciones.length, 'devolución', 'devoluciones')} · {formatearDinero(total)}
            </span>
          )
        }
      />
      <Panel etiqueta="Lista de devoluciones" sinRelleno className="min-h-0 flex-1">
        <div className="flex h-full flex-col">
          <div className="flex flex-wrap items-center gap-2 border-b border-borde p-3">
            <SwitchRango valor={rango} alCambiar={cambiarRangoDevoluciones} />
            {rango.tipo === 'personalizado' && (
              <CamposRango valor={rango} alCambiar={cambiarRangoDevoluciones} maximoDias={35} compacto />
            )}
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {datos &&
              (devoluciones.length === 0 ? (
                <Vacio titulo="No hay devoluciones en estas fechas.">
                  Las devoluciones se hacen desde el detalle de la venta, en Historial.
                </Vacio>
              ) : (
                <>
                  <Tabla
                    etiqueta="Devoluciones"
                    columnas={columnas}
                    filas={devoluciones}
                    clave={(d) => d.id}
                    alElegir={(d) => navegar(`/ventas/${d.ventaId}`)}
                  />
                  <p className="flex min-h-[52px] items-center justify-between border-t border-borde px-4 font-bold">
                    <span>Total ({devoluciones.length})</span>
                    <span className="cifras">{formatearDinero(total)}</span>
                  </p>
                </>
              ))}
          </div>
        </div>
      </Panel>
    </section>
  );
}
