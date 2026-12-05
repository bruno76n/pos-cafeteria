import { clasesEntrada } from '@/componentes/Campo';
import type { EleccionRango, TipoRango } from '@/componentes/SelectorRango';
import { Switch } from '@/componentes/Switch';
import { diaLocal, diasEntre, rangoPredefinido, type RangoDias } from '@/dominio/fechas';

const OPCIONES: { valor: TipoRango; texto: string }[] = [
  { valor: 'hoy', texto: 'Hoy' },
  { valor: 'ayer', texto: 'Ayer' },
  { valor: 'semana', texto: 'Semana' },
  { valor: 'mes', texto: 'Mes' },
  { valor: 'personalizado', texto: 'Fechas' },
];

/** Un rango predefinido siempre se calcula con el día de hoy (la app puede quedar abierta de un día a otro). */
export function rangoAlDia(eleccion: EleccionRango, hoy = diaLocal()): EleccionRango {
  return eleccion.tipo === 'personalizado'
    ? eleccion
    : { tipo: eleccion.tipo, rango: rangoPredefinido(eleccion.tipo, hoy) };
}

/**
 * Rango de fechas con el Switch de la dirección B: Hoy, Ayer, Semana, Mes o Fechas (desde/hasta,
 * máximo `maximoDias`). Misma forma que SelectorRango.
 */
export function SwitchRango({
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
    <div className="flex flex-wrap items-center gap-2">
      <Switch
        etiqueta="Rango de fechas"
        opciones={OPCIONES}
        valor={valor.tipo}
        alCambiar={(tipo) =>
          alCambiar({
            tipo,
            rango: tipo === 'personalizado' ? valor.rango : rangoPredefinido(tipo, hoy),
          })
        }
      />
      {valor.tipo === 'personalizado' &&
        (['desde', 'hasta'] as const).map((campo) => (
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
