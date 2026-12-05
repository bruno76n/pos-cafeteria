import { Campo, clasesEntrada } from './Campo';
import { Switch } from './Switch';
import {
  diaLocal,
  diasEntre,
  rangoPredefinido,
  type RangoDias,
  type RangoPredefinido,
} from '@/dominio/fechas';

export type TipoRango = RangoPredefinido | 'personalizado';

export interface EleccionRango {
  tipo: TipoRango;
  rango: RangoDias;
}

const OPCIONES: { valor: TipoRango; texto: string; etiqueta: string }[] = [
  { valor: 'hoy', texto: 'Hoy', etiqueta: 'Hoy' },
  { valor: 'ayer', texto: 'Ayer', etiqueta: 'Ayer' },
  { valor: 'semana', texto: 'Semana', etiqueta: 'Esta semana' },
  { valor: 'mes', texto: 'Mes', etiqueta: 'Este mes' },
  { valor: 'personalizado', texto: 'Rango', etiqueta: 'Rango personalizado' },
];

export const rangoInicial = (): EleccionRango => ({ tipo: 'hoy', rango: rangoPredefinido('hoy') });

/** Un rango predefinido siempre se calcula con el día de hoy (la app puede quedar abierta de un día a otro). */
export function rangoAlDia(eleccion: EleccionRango, hoy = diaLocal()): EleccionRango {
  return eleccion.tipo === 'personalizado'
    ? eleccion
    : { tipo: eleccion.tipo, rango: rangoPredefinido(eleccion.tipo, hoy) };
}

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
 * `maximoDias` se recorta el otro extremo. `compacto` los pone en línea (barras de filtros).
 */
export function CamposRango({
  valor,
  alCambiar,
  maximoDias = 92,
  compacto = false,
}: {
  valor: EleccionRango;
  alCambiar: (valor: EleccionRango) => void;
  maximoDias?: number;
  compacto?: boolean;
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
  const campos = ['desde', 'hasta'] as const;
  if (compacto) {
    return (
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Rango personalizado">
        {campos.map((campo) => (
          <label key={campo} className="flex items-center gap-2 text-etiqueta font-bold text-secundario">
            {campo === 'desde' ? 'Desde' : 'Hasta'}
            <span className="w-44">
              <input
                type="date"
                className={clasesEntrada}
                max={hoy}
                value={valor.rango[campo]}
                onChange={(e) => cambiarDia(campo, e.target.value)}
              />
            </span>
          </label>
        ))}
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-end gap-3" role="group" aria-label="Rango personalizado">
      {campos.map((campo) => (
        <Campo
          key={campo}
          etiqueta={campo === 'desde' ? 'Desde' : 'Hasta'}
          type="date"
          max={hoy}
          value={valor.rango[campo]}
          onChange={(e) => cambiarDia(campo, e.target.value)}
          className="w-48"
        />
      ))}
      <p className="pb-3 text-etiqueta text-secundario">Hasta {maximoDias} días.</p>
    </div>
  );
}
