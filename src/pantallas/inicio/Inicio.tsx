import { ChevronRight, Plus } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { clasesBoton } from '@/componentes/Boton';
import { Fila } from '@/componentes/Fila';
import { Insignia } from '@/componentes/Insignia';
import { Panel } from '@/componentes/Panel';
import { EncabezadoPantalla } from '@/componentes/Shell';
import { Tabla } from '@/componentes/Tabla';
import {
  useConfig,
  useCuentasAbiertasConLineas,
  useDatosDelRango,
  useDatosDelTurno,
  useDispositivoActual,
  useTurnoAbierto,
} from '@/datos/consultas';
import { avisoCajaAbierta, resumirTurno } from '@/dominio/caja';
import { calcularTotales } from '@/dominio/carrito';
import { NOMBRE_METODO } from '@/dominio/cobro';
import { formatearDinero, type Centavos } from '@/dominio/dinero';
import { diaLocal, formatearFecha, formatearHora, horaLocal } from '@/dominio/fechas';
import { calcularReporte, type Reporte } from '@/dominio/reportes';
import type { MetodoPago, Turno } from '@/dominio/tipos';
import { useUsuarioActivo } from '@/estado/sesion';
import { Barras } from '@/pantallas/reportes/componentes/Barras';
import { contar, enumerar, etiquetaHora, fechaLarga } from '@/pantallas/reportes/componentes/textos';

const METODOS: MetodoPago[] = ['efectivo', 'tarjeta', 'transferencia'];
const NEGRITA = 'font-bold text-tinta';

interface Cuentas {
  cantidad: number;
  porCobrar: Centavos;
}

/** "Hay 2 cuentas abiertas con $245.00 por cobrar." */
function frasesCuentas(cuentas: Cuentas | null): ReactNode {
  if (!cuentas || cuentas.cantidad === 0) return null;
  return (
    <>
      {' '}
      Hay <b className={NEGRITA}>{contar(cuentas.cantidad, 'cuenta abierta', 'cuentas abiertas')}</b> con{' '}
      <b className={NEGRITA}>{formatearDinero(cuentas.porCobrar)}</b> por cobrar.
    </>
  );
}

/** Cifras del día en una lectura: total, ventas, ticket promedio, ajustes, gastos y cuentas. */
function LecturaDelDia({ r, cuentas }: { r: Reporte; cuentas: Cuentas | null }) {
  const ajustes = [
    r.cancelaciones.cantidad > 0 &&
      `${contar(r.cancelaciones.cantidad, 'cancelación', 'cancelaciones')} por ${formatearDinero(r.cancelaciones.importe)}`,
    r.devoluciones.cantidad > 0 &&
      `${contar(r.devoluciones.cantidad, 'devolución', 'devoluciones')} por ${formatearDinero(r.devoluciones.importe)}`,
  ].filter((t): t is string => Boolean(t));
  return (
    <p className="mt-3 max-w-[64ch] text-producto leading-[1.6] text-secundario">
      {r.numeroVentas > 0 ? (
        <>
          Llevas <b className={NEGRITA}>{formatearDinero(r.totalVendido)}</b> en{' '}
          <b className={NEGRITA}>{contar(r.numeroVentas, 'venta', 'ventas')}</b>, con un ticket promedio de{' '}
          <b className={NEGRITA}>{formatearDinero(r.ticketPromedio)}</b>.
        </>
      ) : (
        'Todavía no hay ventas hoy.'
      )}
      {ajustes.length > 0 && ` Hubo ${enumerar(ajustes)}.`}
      {r.gastos.total > 0 && ` Los gastos suman ${formatearDinero(r.gastos.total)}.`}
      {frasesCuentas(cuentas)}
    </p>
  );
}

/** Estado de la caja de este dispositivo; el efectivo esperado solo con permiso de ver reportes. */
function PanelCaja({
  turno,
  hoy,
  conMontos,
  cuentas,
}: {
  turno: Turno | null;
  hoy: string;
  conMontos: boolean;
  /** Cuentas abiertas con enlace a la lista (solo si el usuario vende en esta caja). */
  cuentas: Cuentas | null;
}) {
  const datos = useDatosDelTurno(turno?.id);
  const resumen = turno && datos ? resumirTurno({ turno, ...datos }) : null;
  return (
    <Panel titulo="Caja">
      {turno ? (
        <>
          <Fila
            etiqueta={`Abierta por ${turno.abiertoPor.nombre}`}
            descripcion={`Desde las ${etiquetaHora(formatearHora(turno.abiertoEn))}${
              turno.dia !== hoy ? ` del ${formatearFecha(turno.abiertoEn)}` : ''
            }`}
          >
            <Insignia tono="exito">Abierta</Insignia>
          </Fila>
          {resumen && <Fila etiqueta="Ventas del turno">{resumen.ventas}</Fila>}
          {resumen && conMontos && (
            <Fila etiqueta="Efectivo esperado">
              <b className="text-producto font-extrabold">{formatearDinero(resumen.efectivoEsperado)}</b>
            </Fila>
          )}
        </>
      ) : (
        <Fila etiqueta="Este dispositivo" descripcion="Sin turno abierto">
          <Insignia>Cerrada</Insignia>
        </Fila>
      )}
      {cuentas && cuentas.cantidad > 0 && (
        <Link
          to="/cuentas"
          className="-mx-2 flex min-h-[52px] items-center justify-between gap-4 rounded-boton px-2 active:bg-fondo"
        >
          <span className="font-semibold underline decoration-tenue/50 underline-offset-4">
            {contar(cuentas.cantidad, 'cuenta abierta', 'cuentas abiertas')}
          </span>
          <span className="cifras flex items-center gap-1 text-secundario">
            {formatearDinero(cuentas.porCobrar)} por cobrar
            <ChevronRight aria-hidden size={18} />
          </span>
        </Link>
      )}
    </Panel>
  );
}

function FormasDePago({ r }: { r: Reporte }) {
  const total = METODOS.reduce((s, m) => s + r.porMetodo[m], 0);
  return (
    <Panel titulo="Formas de pago" sinRelleno>
      <Tabla
        etiqueta="Formas de pago"
        filas={METODOS}
        clave={(m) => m}
        columnas={[
          { titulo: 'Forma de pago', celda: (m) => NOMBRE_METODO[m] },
          {
            titulo: 'Del total',
            alinear: 'derecha',
            celda: (m) => (
              <span className="text-tenue">
                {total > 0 ? `${Math.round((r.porMetodo[m] * 100) / total)}%` : '—'}
              </span>
            ),
          },
          {
            titulo: 'Importe',
            alinear: 'derecha',
            celda: (m) => <b>{formatearDinero(r.porMetodo[m])}</b>,
          },
        ]}
      />
    </Panel>
  );
}

function MasVendidos({ r }: { r: Reporte }) {
  return (
    <Panel titulo="Más vendidos" sinRelleno>
      <Tabla
        etiqueta="Más vendidos hoy"
        filas={r.productos.slice(0, 5)}
        clave={(p) => p.productoId}
        vacio="Todavía no hay ventas hoy."
        columnas={[
          { titulo: 'Producto', celda: (p) => <b>{p.nombre}</b> },
          { titulo: 'Cantidad', alinear: 'derecha', celda: (p) => p.cantidad },
          { titulo: 'Importe', alinear: 'derecha', celda: (p) => formatearDinero(p.importe) },
        ]}
      />
    </Panel>
  );
}

/**
 * Resumen del día como lectura: fecha grande, un párrafo con las cifras, ventas por hora, la caja,
 * formas de pago y más vendidos. Sin `verReportes` solo se ven la caja y las cuentas abiertas.
 */
export function Inicio() {
  const hoy = diaLocal();
  const dispositivo = useDispositivoActual();
  const turno = useTurnoAbierto(dispositivo?.id);
  const datos = useDatosDelRango({ desde: hoy, hasta: hoy });
  const config = useConfig();
  const abiertas = useCuentasAbiertasConLineas();
  const { puede, usuario } = useUsuarioActivo();
  if (turno === undefined || !datos || !usuario || !config || !abiertas) return null;

  const verCifras = puede('verReportes');
  const vende = dispositivo?.tipo === 'caja' && puede('vender');
  const cuentas: Cuentas | null =
    vende || verCifras
      ? {
          cantidad: abiertas.length,
          porCobrar: abiertas.reduce((s, c) => s + calcularTotales(c.lineas, null, config.ventas).total, 0),
        }
      : null;
  const aviso = turno ? avisoCajaAbierta(turno.dia, hoy) : null;
  const r = verCifras ? calcularReporte(datos, { desde: hoy, hasta: hoy }) : null;
  const horaActual = horaLocal(new Date());
  const barras =
    r?.barras.map((b) => ({
      clave: b.etiqueta,
      etiqueta: etiquetaHora(b.etiqueta),
      importe: b.importe,
      ventas: b.ventas,
      resaltada: Number(b.etiqueta.slice(0, 2)) === horaActual,
    })) ?? [];

  const fecha = <h1 className="text-total leading-tight font-extrabold tracking-tight">{fechaLarga(hoy)}</h1>;
  const caja = <PanelCaja turno={turno} hoy={hoy} conMontos={verCifras} cuentas={vende ? cuentas : null} />;

  return (
    <section className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4 [&>*]:shrink-0">
      <EncabezadoPantalla
        acciones={
          vende && (
            <Link to="/venta" className={`${clasesBoton('primario')} h-[52px]`}>
              {turno ? (
                <>
                  <Plus aria-hidden size={20} /> Nueva orden
                </>
              ) : (
                'Abrir caja'
              )}
            </Link>
          )
        }
      />
      {aviso && (
        <p className="rounded-panel bg-aviso-fondo px-5 py-4 font-semibold text-aviso" role="alert">
          {aviso}
        </p>
      )}
      {r ? (
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_400px]">
          <div className="flex min-w-0 flex-col gap-4">
            <Panel etiqueta="Hoy">
              {fecha}
              <LecturaDelDia r={r} cuentas={cuentas} />
              {barras.length > 0 && (
                <>
                  <h2 className="mt-6 mb-3 text-etiqueta font-bold text-secundario">Ventas por hora</h2>
                  <Barras etiqueta="Ventas por hora" barras={barras} />
                </>
              )}
            </Panel>
            <FormasDePago r={r} />
          </div>
          <div className="flex min-w-0 flex-col gap-4">
            {caja}
            <MasVendidos r={r} />
          </div>
        </div>
      ) : (
        // Sin permiso de reportes: una sola columna de lectura con el saludo y la caja.
        <div className="flex max-w-[760px] flex-col gap-4">
          <Panel etiqueta="Hoy">
            {fecha}
            <p className="mt-3 max-w-[64ch] text-producto leading-[1.6] text-secundario">
              Hola, {usuario.nombre}.{frasesCuentas(cuentas)}
            </p>
          </Panel>
          {caja}
        </div>
      )}
    </section>
  );
}
