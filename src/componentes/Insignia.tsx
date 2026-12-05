import type { ReactNode } from 'react';

const TONOS = {
  neutro: 'bg-fondo text-secundario border-borde',
  ambar: 'bg-aviso-fondo text-aviso border-aviso/20',
  faltante: 'bg-error/10 text-error border-error/20',
  cafeto: 'bg-pantano/10 text-pantano border-pantano/20',
};

export function Insignia({ tono = 'neutro', children }: { tono?: keyof typeof TONOS; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-etiqueta font-semibold ${TONOS[tono]}`}
    >
      {children}
    </span>
  );
}
