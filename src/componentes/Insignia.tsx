import type { ReactNode } from 'react';

export type TonoInsignia = 'neutro' | 'exito' | 'aviso' | 'error';

const TONOS: Record<TonoInsignia, string> = {
  neutro: 'bg-pista text-secundario',
  exito: 'bg-exito/10 text-exito',
  aviso: 'bg-aviso-fondo text-aviso',
  error: 'bg-error/10 text-error',
};

/** Insignia de estado: punto y texto del mismo tono. */
export function Insignia({ tono = 'neutro', children }: { tono?: TonoInsignia; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-etiqueta font-bold whitespace-nowrap ${TONOS[tono]}`}
    >
      <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-current" />
      {children}
    </span>
  );
}
