import { Download } from 'lucide-react';
import { useState } from 'react';
import { Boton } from '@/componentes/Boton';
import { Panel } from '@/componentes/Panel';
import { Pantalla } from '@/componentes/Pantalla';
import { rangoInicial, type EleccionRango } from '@/componentes/SelectorRango';
import { Switch } from '@/componentes/Switch';
import { TablaCifras } from '@/componentes/TablaCifras';
import { useDatosReporte } from '@/datos/reportes';
import { formatearDinero } from '@/dominio/dinero';
import { diaLocal, horaLocal, type RangoDias } from '@/dominio/fechas';
import { calcularReporte, type Reporte } from '@/dominio/reportes';
import { Barras, type BarraVista } from './componentes/Barras';
import { CamposRango, SwitchRango } from './componentes/RangoFechas';
import { contar, enumerar, etiquetaDia, etiquetaHora, fechaLarga, textoRango } from './componentes/textos';
import { armarTabla, csvResumen, filasResumen, TABLAS, type IdTabla, type Orden } from './tablas';

function descargarCSV(nombre: string, contenido: string) {
  const url = URL.createObjectURL(new Blob([contenido], { type: 'text/csv;charset=utf-8' }));
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombre;
  enlace.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** El rango cabe en la barra superior desde 1100 px; en pantallas más angostas va arriba del contenido. */
const EN_BARRA = 'hidden min-[1100px]:block';
const EN_CONTENIDO = 'min-[1100px]:hidden';

/** Barras por hora (un día) o por día (rango); la hora o el día actual va resaltado. */
function barrasDe(r: Reporte, rango: RangoDias, hoy: string): BarraVista[] {
  if (rango.desde === rango.hasta) {
    const horaActual = rango.desde === hoy ? horaLocal(new Date()) : -1;
    return r.barras.map((b) => ({
      clave: b.etiqueta,
      etiqueta: etiquetaHora(b.etiqueta),
      importe: b.importe,
      ventas: b.ventas,
      resaltada: Number(b.etiqueta.slice(0, 2)) === horaActual,
    }));
  }
  return r.barras.map((b) => ({
    clave: b.etiqueta,
    etiqueta: etiquetaDia(b.etiqueta, r.barras.length),
    descripcion: fechaLarga(b.etiqueta, hoy),
    importe: b.importe,
    ventas: b.ventas,
    resaltada: b.etiqueta === hoy,
  }));
}

/** El párrafo de lectura: ventas netas, número, ticket promedio, cancelaciones, devoluciones y gastos. */
function Lectura({ r }: { r: Reporte }) {
  if (r.ventasBrutas === 0)
    return <p className="text-producto text-secundario">No hay ventas en estas fechas.</p>;
  const ajustes = [
    r.cancelaciones.cantidad > 0 &&
      `${contar(r.cancelaciones.cantidad, 'cancelación', 'cancelaciones')} por ${formatearDinero(r.cancelaciones.importe)}`,
    r.devoluciones.cantidad > 0 &&
      `${contar(r.devoluciones.cantidad, 'devolución', 'devoluciones')} por ${formatearDinero(r.devoluciones.importe)}`,
  ].filter((t): t is string => Boolean(t));
  const b = 'font-bold text-tinta';
  return (
    <p className="max-w-[68ch] text-producto leading-[1.6] text-secundario">
      Ventas netas de <b className={b}>{formatearDinero(r.ventasNetas)}</b> en{' '}
      <b className={b}>{contar(r.numeroVentas, 'venta', 'ventas')}</b>, con un ticket promedio de{' '}
      <b className={b}>{formatearDinero(r.ticketPromedio)}</b>.
      {ajustes.length > 0 && ` Hubo ${enumerar(ajustes)}.`}
      {r.descuentos > 0 && ` Se dieron ${formatearDinero(r.descuentos)} en descuentos.`}
      {r.gastos.total > 0 && ` Los gastos suman ${formatearDinero(r.gastos.total)}.`}
    </p>
  );
}

/** Reportes por rango (Hoy, Ayer, Semana, Mes o Rango de hasta 92 días) con exportación a CSV. */
export function Reportes() {
  const [rango, setRango] = useState<EleccionRango>(rangoInicial);
  const [tabla, setTabla] = useState<IdTabla>('productos');
  const [orden, setOrden] = useState<Orden>('importe');
  const estado = useDatosReporte(rango.rango);
  const reporte = estado.tipo === 'listo' ? calcularReporte(estado.datos, rango.rango) : null;
  const armada = reporte ? armarTabla(tabla, reporte, orden) : null;
  const hoy = diaLocal();
  const unDia = rango.rango.desde === rango.rango.hasta;
  const sufijo = `${rango.rango.desde}_${rango.rango.hasta}`;
  const personalizado = rango.tipo === 'personalizado';
  const nombreTabla = TABLAS.find((t) => t.valor === tabla)!;

  return (
    <Pantalla
      titulo="Reportes"
      // En el celular la barra no alcanza para título y fechas: queda el título.
      detalle={<span className="hidden sm:inline">{textoRango(rango.rango, hoy)}</span>}
      acciones={
        <>
          <div className={EN_BARRA}>
            <SwitchRango valor={rango} alCambiar={setRango} />
          </div>
          <Boton
            onClick={() => armada && descargarCSV(`reporte-${tabla}-${sufijo}.csv`, armada.csv())}
            disabled={!armada}
            aria-label="Exportar CSV"
          >
            {/* En el celular solo el ícono, para que el título quepa en la barra. */}
            <Download aria-hidden size={18} /> <span className="hidden sm:inline">Exportar CSV</span>
          </Boton>
        </>
      }
    >
      <Panel etiqueta="Fechas del reporte" className={personalizado ? '' : EN_CONTENIDO}>
        <div className="flex flex-wrap items-end gap-x-6 gap-y-4">
          <div className={EN_CONTENIDO}>
            <SwitchRango valor={rango} alCambiar={setRango} />
          </div>
          {personalizado && <CamposRango valor={rango} alCambiar={setRango} />}
        </div>
      </Panel>

      {estado.tipo === 'cargando' && <p className="px-1 text-secundario">Cargando…</p>}
      {estado.tipo === 'error' && (
        <p className="rounded-panel bg-aviso-fondo px-5 py-4 font-semibold text-aviso" role="alert">
          {estado.mensaje}
        </p>
      )}
      {estado.tipo === 'listo' && estado.aviso && (
        <p className="rounded-panel bg-aviso-fondo px-5 py-4 font-semibold text-aviso" role="status">
          {estado.aviso}
        </p>
      )}

      {reporte && armada && (
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="flex min-w-0 flex-col gap-4">
            <Panel etiqueta="Ventas del periodo">
              <Lectura r={reporte} />
              {reporte.ventasBrutas > 0 && (
                <>
                  <h2 className="mt-6 mb-3 text-etiqueta font-bold text-secundario">
                    {unDia ? 'Ventas por hora' : 'Ventas por día'}
                  </h2>
                  <Barras
                    etiqueta={unDia ? 'Ventas por hora' : 'Ventas por día'}
                    barras={barrasDe(reporte, rango.rango, hoy)}
                  />
                </>
              )}
            </Panel>

            <Panel etiqueta="Detalle" sinRelleno>
              <div className="flex flex-wrap items-center gap-3 border-b border-borde px-5 py-3">
                <Switch etiqueta="Tabla" opciones={TABLAS} valor={tabla} alCambiar={setTabla} />
                <span className="text-etiqueta text-secundario">
                  {contar(armada.cantidad, nombreTabla.singular, nombreTabla.texto.toLowerCase())}
                </span>
                {tabla === 'productos' && (
                  <Switch
                    etiqueta="Ordenar por"
                    className="ml-auto"
                    opciones={[
                      { valor: 'importe', texto: 'Por importe' },
                      { valor: 'cantidad', texto: 'Por cantidad' },
                    ]}
                    valor={orden}
                    alCambiar={setOrden}
                  />
                )}
              </div>
              {armada.vista}
            </Panel>
          </div>

          <Panel
            titulo="Resumen"
            etiqueta="Resumen"
            acciones={
              <Boton
                tamano="chico"
                variante="fantasma"
                aria-label="Exportar resumen en CSV"
                onClick={() => descargarCSV(`reporte-resumen-${sufijo}.csv`, csvResumen(reporte))}
              >
                <Download aria-hidden size={16} /> CSV
              </Boton>
            }
          >
            <TablaCifras
              filas={filasResumen(reporte).map((f) =>
                f.etiqueta.startsWith('  ')
                  ? { ...f, etiqueta: <span className="pl-4">{f.etiqueta.trim()}</span> }
                  : f,
              )}
            />
          </Panel>
        </div>
      )}
    </Pantalla>
  );
}
