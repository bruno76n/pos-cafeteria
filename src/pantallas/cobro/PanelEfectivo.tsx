import { Check } from 'lucide-react';
import { useId, useState, type ReactNode } from 'react';
import { BloqueColor } from '@/componentes/BloqueColor';
import { Boton } from '@/componentes/Boton';
import { aplicarTecla, TecladoNumerico } from '@/componentes/TecladoNumerico';
import { billetesSugeridos, type NuevoPago } from '@/dominio/cobro';
import { formatearDinero, formatearDineroCorto, type Centavos } from '@/dominio/dinero';
import { CLASES_ACCION, CuerpoMetodo } from './componentes/CuerpoMetodo';

const SUBTITULO = 'text-etiqueta font-bold text-tenue';

/**
 * Bloque de pago rápido: el monto grande y debajo el detalle ("cambio $15.00"). El detalle se lee
 * como descripción, así el nombre del botón es solo el monto ("$100", "Exacto").
 */
function PagoRapido({
  titulo,
  detalle,
  dinero = false,
  elegido,
  alTocar,
}: {
  titulo: string;
  detalle: string;
  dinero?: boolean;
  elegido: boolean;
  alTocar: () => void;
}) {
  const idDetalle = useId();
  return (
    <BloqueColor
      forma="opcion"
      color={dinero ? 'dinero' : 'neutro'}
      elegido={elegido}
      aria-describedby={idDetalle}
      onClick={alTocar}
      className="h-[72px]"
      titulo={
        <span className="flex flex-col gap-0.5">
          <span className="cifras text-[19px] leading-tight font-extrabold">{titulo}</span>
          <span id={idDetalle} aria-hidden className="cifras text-etiqueta font-semibold opacity-85">
            {detalle}
          </span>
          {elegido && (
            <span
              aria-hidden
              className={`absolute top-2.5 right-2.5 grid size-6 place-items-center rounded-full ${
                dinero ? 'bg-white text-pantano' : 'bg-tinta text-superficie'
              }`}
            >
              <Check size={15} strokeWidth={3} />
            </span>
          )}
        </span>
      }
    />
  );
}

/** Renglón del visor: etiqueta a la izquierda y cifra grande a la derecha. */
function Renglon({
  etiqueta,
  children,
  className = '',
}: {
  etiqueta: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-divisor py-4 last:border-b-0">
      <span className="font-bold text-secundario">{etiqueta}</span>
      <span className={`cifras leading-none font-extrabold ${className}`} aria-live="polite">
        {children}
      </span>
    </div>
  );
}

/**
 * Pago rápido en bloques (Exacto en verde pantano, billetes con su cambio) u otro monto con el
 * teclado; muestra lo recibido y el cambio (o lo que falta). "Confirmar cobro" si cubre lo
 * pendiente; si no, "Agregar pago" para completar con otro método.
 */
export function PanelEfectivo({
  pendiente,
  alPagar,
  aviso,
}: {
  pendiente: Centavos;
  alPagar: (pago: NuevoPago) => void;
  /** Error del pago (arriba del botón). */
  aviso?: ReactNode;
}) {
  const [recibido, setRecibido] = useState<Centavos | null>(null);
  const [tecleado, setTecleado] = useState('');
  const id = useId();
  const cubre = recibido !== null && recibido >= pendiente;
  const falta = recibido !== null && recibido > 0 && !cubre;

  const elegir = (monto: Centavos) => {
    setRecibido(monto);
    setTecleado('');
  };

  return (
    <CuerpoMetodo
      aviso={aviso}
      accion={
        <Boton
          variante="dinero"
          tamano="enorme"
          className={CLASES_ACCION}
          disabled={!recibido}
          onClick={() => recibido && alPagar({ metodo: 'efectivo', monto: recibido })}
        >
          {cubre || !recibido ? 'Confirmar cobro' : 'Agregar pago'}
        </Boton>
      }
    >
      <div role="group" aria-labelledby={`${id}-rapido`} className="flex flex-col gap-2">
        <h3 id={`${id}-rapido`} className={SUBTITULO}>
          Pago rápido
        </h3>
        <div className="grid grid-cols-4 gap-2">
          <PagoRapido
            dinero
            titulo="Exacto"
            detalle={formatearDinero(pendiente)}
            elegido={recibido === pendiente && tecleado === ''}
            alTocar={() => elegir(pendiente)}
          />
          {billetesSugeridos(pendiente).map((b) => (
            <PagoRapido
              key={b}
              titulo={formatearDineroCorto(b)}
              detalle={`cambio ${formatearDinero(b - pendiente)}`}
              elegido={recibido === b && tecleado === ''}
              alTocar={() => elegir(b)}
            />
          ))}
        </div>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-5 max-sm:grid-cols-1">
        <div role="group" aria-labelledby={`${id}-otro`} className="flex flex-col gap-2">
          <h3 id={`${id}-otro`} className={SUBTITULO}>
            Otro monto
          </h3>
          <TecladoNumerico
            alTecla={(t) => {
              const texto = aplicarTecla(tecleado, t);
              setTecleado(texto);
              setRecibido(texto ? Number(texto) * 100 : null);
            }}
          />
        </div>

        <div className="flex min-w-0 flex-col justify-center pt-5">
          <Renglon etiqueta="Recibido" className="text-[28px]">
            {recibido === null ? '—' : formatearDinero(recibido)}
          </Renglon>
          {falta ? (
            <Renglon etiqueta="Falta" className="text-[48px] text-error">
              {formatearDinero(pendiente - recibido)}
            </Renglon>
          ) : (
            <Renglon etiqueta="Cambio" className="text-[48px]">
              {formatearDinero(cubre ? recibido - pendiente : 0)}
            </Renglon>
          )}
        </div>
      </div>
    </CuerpoMetodo>
  );
}
