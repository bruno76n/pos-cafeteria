import { Campo } from '@/componentes/Campo';
import type { EleccionRango, TipoRango } from '@/componentes/SelectorRango';
import { Switch } from '@/componentes/Switch';
import { diaLocal, diasEntre, rangoPredefinido, type RangoDias } from '@/dominio/fechas';

const OPCIONES: { valor: TipoRango; texto: string; etiqueta: string }[] = [
  { valor: 'hoy', texto: 'Hoy', etiqueta: 'Hoy' },
  { valor: 'ayer', texto: 'Ayer', etiqueta: 'Ayer' },
  { valor: 'semana', texto: 'Semana', etiqueta: 'Esta semana' },
  { valor: 'mes', texto: 'Mes', etiqueta: 'Este mes' },
  { valor: 'personalizado', texto: 'Rango', etiqueta: 'Rango personalizado' },
];

/** Hoy, Ayer, Esta semana, Este mes o Rango (personalizado), como Switch. */
export function SwitchRango({
  valor,
  alCambiar,
  className = '',
}: {
  valor: EleccionRango;
  alCambiar: (valor: EleccionRango) => void;
  className?: string;
}) {
  return (
    <Switch
      etiqueta="Rango de fechas"
      opciones={OPCIONES}
      valor={valor.tipo}
      className={className}
      alCambiar={(tipo) =>
        alCambiar({
          tipo,
          rango: tipo === 'personalizado' ? valor.rango : rangoPredefinido(tipo, diaLocal()),
        })
      }
    />
  );
}

/**
 * Desde y Hasta del rango personalizado: si quedan al revés se intercambian y si pasan de
 * `maximoDias` se recorta el otro extremo (igual que SelectorRango).
 */
export function CamposRango({
  valor,
  alCambiar,
  maximoDias = 92,
}: {
  valor: EleccionRango;
  alCambiar: (valor: EleccionRango) => void;
  maximoDias?: number;
}) {
  const hoy = diaLocal();
  const cambiarDia = (campo: 'desde' | 'hasta', dia: string) => {
    if (!dia) return;
    const nuevo: RangoDias = { ...valor.rango, [campo]: dia };
    let { desde, hasta } = nuevo;
    if (diasEntre(desde, hasta) < 0) [desde, hasta] = [hasta, desde];
    if (diasEntre(desde, hasta) >= maximoDias) {
      if (campo === 'desde') hasta = desde;
      else desde = hasta;
    }
    alCambiar({ tipo: 'personalizado', rango: { desde, hasta } });
  };
  return (
    <div className="flex flex-wrap items-end gap-3" role="group" aria-label="Rango personalizado">
      <Campo
        etiqueta="Desde"
        type="date"
        max={hoy}
        value={valor.rango.desde}
        onChange={(e) => cambiarDia('desde', e.target.value)}
        className="w-48"
      />
      <Campo
        etiqueta="Hasta"
        type="date"
        max={hoy}
        value={valor.rango.hasta}
        onChange={(e) => cambiarDia('hasta', e.target.value)}
        className="w-48"
      />
      <p className="pb-3 text-etiqueta text-secundario">Hasta {maximoDias} días.</p>
    </div>
  );
}
