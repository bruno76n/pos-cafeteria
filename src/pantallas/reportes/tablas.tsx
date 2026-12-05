import type { ReactNode } from 'react';
import { Insignia } from '@/componentes/Insignia';
import { Tabla, type ColumnaTabla } from '@/componentes/Tabla';
import type { FilaCifra } from '@/componentes/TablaCifras';
import { aCSV, pesosCSV, type Celda } from '@/dominio/csv';
import { formatearDinero } from '@/dominio/dinero';
import { formatearFechaHora } from '@/dominio/fechas';
import type { Reporte } from '@/dominio/reportes';
import { textoDiferencia } from '@/pantallas/caja/diferencia';

export type IdTabla = 'productos' | 'grupos' | 'cajeros' | 'cortes';
export type Orden = 'importe' | 'cantidad';

export const TABLAS: { valor: IdTabla; texto: string; singular: string }[] = [
  { valor: 'productos', texto: 'Productos', singular: 'producto' },
  { valor: 'grupos', texto: 'Grupos', singular: 'grupo' },
  { valor: 'cajeros', texto: 'Cajeros', singular: 'cajero' },
  { valor: 'cortes', texto: 'Cortes', singular: 'corte' },
];

interface ColumnaReporte<T> extends ColumnaTabla<T> {
  /** Encabezado y valor en el CSV (sin formato de moneda). */
  csvTitulo: string;
  csv: (fila: T) => Celda;
}

interface Definicion<T> {
  filas: readonly T[];
  clave: (fila: T) => string;
  columnas: ColumnaReporte<T>[];
}

export interface TablaArmada {
  vista: ReactNode;
  /** Conteo para el detalle del panel ("12 productos"). */
  cantidad: number;
  csv: () => string;
}

const VACIO = 'No hay datos en estas fechas.';

function armar<T>(etiqueta: string, def: Definicion<T>): TablaArmada {
  return {
    vista: (
      <Tabla etiqueta={etiqueta} columnas={def.columnas} filas={def.filas} clave={def.clave} vacio={VACIO} />
    ),
    cantidad: def.filas.length,
    csv: () =>
      aCSV(
        def.columnas.map((c) => c.csvTitulo),
        def.filas.map((f) => def.columnas.map((c) => c.csv(f))),
      ),
  };
}

const negritas = (texto: ReactNode) => <span className="font-bold">{texto}</span>;
const porcentaje = (p: number) => `${p.toFixed(1)}%`;

/** Las cuatro tablas de Reportes (vista y CSV con las mismas columnas). */
export function armarTabla(id: IdTabla, r: Reporte, orden: Orden): TablaArmada {
  switch (id) {
    case 'productos': {
      const productos = [...r.productos].sort((a, b) =>
        orden === 'importe' ? b.importe - a.importe : b.cantidad - a.cantidad,
      );
      // "Top 10" (por importe) solo dice algo si hay más de diez productos y se ordena por cantidad:
      // por importe, los diez primeros renglones ya son el top 10.
      const top = new Set(
        r.productos.length > 10 && orden === 'cantidad'
          ? [...r.productos]
              .sort((a, b) => b.importe - a.importe)
              .slice(0, 10)
              .map((p) => p.productoId)
          : [],
      );
      return armar('Ventas por producto', {
        filas: productos,
        clave: (p) => p.productoId,
        columnas: [
          {
            titulo: 'Producto',
            csvTitulo: 'Producto',
            celda: (p) => (
              <span className="flex items-center gap-2 font-bold">
                {p.nombre} {top.has(p.productoId) && <Insignia>Top 10</Insignia>}
              </span>
            ),
            csv: (p) => p.nombre,
          },
          {
            titulo: 'Grupo',
            csvTitulo: 'Grupo',
            celda: (p) => p.categoriaNombre,
            csv: (p) => p.categoriaNombre,
          },
          {
            titulo: 'Cantidad',
            csvTitulo: 'Cantidad',
            alinear: 'derecha',
            celda: (p) => p.cantidad,
            csv: (p) => p.cantidad,
          },
          {
            titulo: 'Importe',
            csvTitulo: 'Importe',
            alinear: 'derecha',
            celda: (p) => negritas(formatearDinero(p.importe)),
            csv: (p) => pesosCSV(p.importe),
          },
          {
            titulo: 'Del total',
            csvTitulo: '% del total',
            alinear: 'derecha',
            celda: (p) => porcentaje(p.porcentaje),
            csv: (p) => p.porcentaje,
          },
        ],
      });
    }
    case 'grupos':
      return armar('Ventas por grupo', {
        filas: r.categorias,
        clave: (c) => c.categoriaId,
        columnas: [
          { titulo: 'Grupo', csvTitulo: 'Grupo', celda: (c) => negritas(c.nombre), csv: (c) => c.nombre },
          {
            titulo: 'Cantidad',
            csvTitulo: 'Cantidad',
            alinear: 'derecha',
            celda: (c) => c.cantidad,
            csv: (c) => c.cantidad,
          },
          {
            titulo: 'Importe',
            csvTitulo: 'Importe',
            alinear: 'derecha',
            celda: (c) => negritas(formatearDinero(c.importe)),
            csv: (c) => pesosCSV(c.importe),
          },
          {
            titulo: 'Del total',
            csvTitulo: '% del total',
            alinear: 'derecha',
            celda: (c) => porcentaje(c.porcentaje),
            csv: (c) => c.porcentaje,
          },
        ],
      });
    case 'cajeros':
      return armar('Ventas por cajero', {
        filas: r.cajeros,
        clave: (c) => c.usuarioId,
        columnas: [
          { titulo: 'Cajero', csvTitulo: 'Cajero', celda: (c) => negritas(c.nombre), csv: (c) => c.nombre },
          {
            titulo: 'Ventas',
            csvTitulo: 'Ventas',
            alinear: 'derecha',
            celda: (c) => c.ventas,
            csv: (c) => c.ventas,
          },
          {
            titulo: 'Total',
            csvTitulo: 'Total',
            alinear: 'derecha',
            celda: (c) => negritas(formatearDinero(c.total)),
            csv: (c) => pesosCSV(c.total),
          },
          {
            titulo: 'Ticket promedio',
            csvTitulo: 'Ticket promedio',
            alinear: 'derecha',
            celda: (c) => formatearDinero(c.ticketPromedio),
            csv: (c) => pesosCSV(c.ticketPromedio),
          },
          {
            titulo: 'Cancelaciones',
            csvTitulo: 'Cancelaciones',
            alinear: 'derecha',
            celda: (c) => c.cancelaciones,
            csv: (c) => c.cancelaciones,
          },
        ],
      });
    case 'cortes':
      return armar('Cortes de caja', {
        filas: r.cortes,
        clave: (t) => t.id,
        columnas: [
          {
            titulo: 'Cierre',
            csvTitulo: 'Cierre',
            celda: (t) => negritas(t.cerradoEn ? formatearFechaHora(t.cerradoEn) : ''),
            csv: (t) => (t.cerradoEn ? formatearFechaHora(t.cerradoEn) : ''),
          },
          {
            titulo: 'Dispositivo',
            csvTitulo: 'Dispositivo',
            celda: (t) => t.dispositivoNombre,
            csv: (t) => t.dispositivoNombre,
          },
          {
            titulo: 'Abrió / cerró',
            csvTitulo: 'Abrió / cerró',
            celda: (t) => `${t.abiertoPor.nombre} / ${t.cerradoPor?.nombre ?? ''}`,
            csv: (t) => `${t.abiertoPor.nombre} / ${t.cerradoPor?.nombre ?? ''}`,
          },
          {
            titulo: 'Total vendido',
            csvTitulo: 'Total vendido',
            alinear: 'derecha',
            celda: (t) => negritas(formatearDinero(t.resumen?.totalVendido ?? 0)),
            csv: (t) => pesosCSV(t.resumen?.totalVendido ?? 0),
          },
          {
            titulo: 'Diferencia',
            csvTitulo: 'Diferencia',
            alinear: 'derecha',
            celda: (t) => {
              const dif = textoDiferencia(t.resumen?.diferencia ?? 0);
              return (
                <span
                  className={`font-semibold ${dif.tono === 'error' ? 'text-error' : dif.tono === 'exito' ? 'text-exito' : ''}`}
                >
                  {dif.texto}
                </span>
              );
            },
            csv: (t) => pesosCSV(t.resumen?.diferencia ?? 0),
          },
        ],
      });
  }
}

/** Cifras del panel Resumen (también son el CSV del resumen). */
export function filasResumen(r: Reporte): (FilaCifra & { etiqueta: string; valor: string })[] {
  return [
    { etiqueta: 'Ventas brutas', valor: formatearDinero(r.ventasBrutas) },
    {
      etiqueta: `Cancelaciones (${r.cancelaciones.cantidad})`,
      valor: formatearDinero(-r.cancelaciones.importe),
    },
    {
      etiqueta: `Devoluciones (${r.devoluciones.cantidad})`,
      valor: formatearDinero(-r.devoluciones.importe),
    },
    { etiqueta: 'Ventas netas', valor: formatearDinero(r.ventasNetas), fuerte: true },
    { etiqueta: 'Número de ventas', valor: String(r.numeroVentas) },
    { etiqueta: 'Ticket promedio', valor: formatearDinero(r.ticketPromedio) },
    { etiqueta: 'Descuentos', valor: formatearDinero(r.descuentos) },
    { etiqueta: 'Efectivo', valor: formatearDinero(r.porMetodo.efectivo) },
    { etiqueta: 'Tarjeta', valor: formatearDinero(r.porMetodo.tarjeta) },
    { etiqueta: 'Transferencia', valor: formatearDinero(r.porMetodo.transferencia) },
    { etiqueta: 'Gastos', valor: formatearDinero(r.gastos.total) },
    ...Object.entries(r.gastos.porCategoria).map(([c, m]) => ({
      etiqueta: `  ${c}`,
      valor: formatearDinero(m),
    })),
  ];
}

export const csvResumen = (r: Reporte) =>
  aCSV(
    ['Concepto', 'Valor'],
    filasResumen(r).map((f) => [f.etiqueta.trim(), f.valor.replace(/[$,]/g, '')]),
  );
