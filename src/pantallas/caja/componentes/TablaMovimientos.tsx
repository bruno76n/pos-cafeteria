import type { ReactNode } from 'react';
import { Boton } from '@/componentes/Boton';
import { Insignia } from '@/componentes/Insignia';
import { Tabla, type ColumnaTabla } from '@/componentes/Tabla';
import { formatearHora } from '@/dominio/fechas';
import type { Movimiento } from '@/dominio/tipos';
import { conSigno } from '../filasResumen';

export const NOMBRE_TIPO: Record<Movimiento['tipo'], string> = {
  entrada: 'Entrada',
  retiro: 'Retiro',
  gasto: 'Gasto',
};

/** "Hielo · Bolsa de hielo"; sin categoría ni concepto, el tipo. */
export const conceptoDe = (m: Movimiento) =>
  [m.categoria, m.concepto].filter(Boolean).join(' · ') || NOMBRE_TIPO[m.tipo];

/** Los movimientos del turno, del más reciente al más antiguo. */
export const ordenarMovimientos = (movimientos: readonly Movimiento[]) =>
  [...movimientos].sort((a, b) => b.fecha.localeCompare(a.fecha));

function Tachado({ si, children }: { si: boolean; children: ReactNode }) {
  return <span className={si ? 'text-secundario line-through' : ''}>{children}</span>;
}

/**
 * Tabla de movimientos (hora, tipo, concepto, quién y monto con signo). Un movimiento anulado queda
 * a la vista tachado. Con `alAnular`, una última columna con "Anular" o quién lo anuló.
 */
export function TablaMovimientos({
  movimientos,
  alAnular,
  vacio,
}: {
  movimientos: readonly Movimiento[];
  alAnular?: (m: Movimiento) => void;
  /** Lo que se ve sin movimientos (en lugar de la tabla). */
  vacio: ReactNode;
}) {
  if (movimientos.length === 0) return vacio;
  const columnas: ColumnaTabla<Movimiento>[] = [
    {
      titulo: 'Hora',
      ancho: 'w-20',
      celda: (m) => <span className="cifras text-secundario">{formatearHora(m.fecha)}</span>,
    },
    {
      titulo: 'Tipo',
      ancho: 'w-28',
      celda: (m) => (
        <Tachado si={m.anulado}>
          <b>{NOMBRE_TIPO[m.tipo]}</b>
        </Tachado>
      ),
    },
    {
      titulo: 'Concepto',
      celda: (m) => (
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <Tachado si={m.anulado}>{conceptoDe(m)}</Tachado>
          {m.anulado && !alAnular && <Insignia tono="error">Anulado</Insignia>}
        </span>
      ),
    },
    { titulo: 'Registró', celda: (m) => <span className="text-secundario">{m.usuario.nombre}</span> },
    {
      titulo: 'Monto',
      alinear: 'derecha',
      celda: (m) => (
        <Tachado si={m.anulado}>
          <b>{conSigno(m.monto, m.tipo === 'entrada' ? '+' : '−')}</b>
        </Tachado>
      ),
    },
  ];
  if (alAnular) {
    columnas.push({
      titulo: <span className="sr-only">Acciones</span>,
      alinear: 'derecha',
      ancho: 'w-48',
      celda: (m) =>
        m.anulado ? (
          <Insignia tono="error">Anulado{m.anuladoPor ? ` por ${m.anuladoPor.nombre}` : ''}</Insignia>
        ) : (
          <Boton tamano="chico" className="-my-1" onClick={() => alAnular(m)}>
            Anular
          </Boton>
        ),
    });
  }
  return (
    <Tabla
      etiqueta="Movimientos del turno"
      columnas={columnas}
      filas={movimientos}
      clave={(m) => m.id}
    />
  );
}
