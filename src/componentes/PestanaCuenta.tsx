import { Plus } from 'lucide-react';
import { formatearDinero } from '@/dominio/dinero';

const BASE =
  'flex h-[46px] shrink-0 items-center gap-2.5 rounded-boton border px-4 text-etiqueta transition-transform duration-100 active:scale-[0.98]';

/**
 * Cuenta abierta como pestaña de la barra superior: punto ámbar si tiene productos por enviar,
 * "7 · Luis", minutos abierta y total. La activa va en negro.
 */
export function PestanaCuenta({
  numero,
  nombre,
  minutos,
  total,
  porEnviar = false,
  caja,
  activa = false,
  alTocar,
}: {
  numero: number;
  nombre?: string | null;
  minutos: number;
  /** Centavos. */
  total: number;
  porEnviar?: boolean;
  /** Nombre del dispositivo, cuando hay varias cajas. */
  caja?: string | null;
  activa?: boolean;
  alTocar: () => void;
}) {
  const titulo = `${numero}${nombre ? ` · ${nombre}` : ''}`;
  const dinero = formatearDinero(total);
  return (
    <button
      type="button"
      aria-current={activa ? 'true' : undefined}
      aria-label={`Cuenta ${titulo}, ${dinero}`}
      aria-description={porEnviar ? 'Tiene productos por enviar a cocina' : undefined}
      onClick={alTocar}
      className={`${BASE} ${activa ? 'border-tinta bg-tinta text-superficie' : 'border-borde bg-superficie text-tinta active:bg-fondo'}`}
    >
      {porEnviar && <span aria-hidden className="size-2 shrink-0 rounded-full bg-ambar" />}
      <b className="max-w-40 truncate text-[14px] font-bold">{titulo}</b>
      {caja && <span className="max-w-24 truncate opacity-70">{caja}</span>}
      <span className="whitespace-nowrap opacity-70">{minutos} min</span>
      <b className="cifras text-[14px] font-bold">{dinero}</b>
    </button>
  );
}

/** "+ Nueva cuenta" al final de las pestañas (borde punteado). */
export function PestanaNuevaCuenta({ activa = false, alTocar }: { activa?: boolean; alTocar: () => void }) {
  return (
    <button
      type="button"
      aria-current={activa ? 'true' : undefined}
      onClick={alTocar}
      className={`${BASE} border-dashed font-bold ${activa ? 'border-tinta bg-pista' : 'border-borde bg-superficie active:bg-fondo'}`}
    >
      <Plus aria-hidden size={16} strokeWidth={2.4} /> Nueva cuenta
    </button>
  );
}
