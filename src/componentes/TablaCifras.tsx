import type { ReactNode } from 'react';

export interface FilaCifra {
  etiqueta: ReactNode;
  valor: ReactNode;
  fuerte?: boolean;
  /** Color del valor: error (rojo) o exito (verde de estado). */
  tono?: 'error' | 'exito';
}

/** Renglones etiqueta / cifra alineada a la derecha. */
export function TablaCifras({ filas, className = '' }: { filas: FilaCifra[]; className?: string }) {
  return (
    <dl className={`flex flex-col ${className}`}>
      {filas.map((f, i) => (
        <div
          key={i}
          className={`flex items-baseline justify-between gap-4 border-b border-divisor py-2.5 last:border-b-0 ${
            f.fuerte ? 'text-producto font-extrabold' : ''
          }`}
        >
          <dt className={f.fuerte ? '' : 'text-secundario'}>{f.etiqueta}</dt>
          <dd
            className={`cifras text-right ${f.tono === 'error' ? 'text-error' : f.tono === 'exito' ? 'text-exito' : ''}`}
          >
            {f.valor}
          </dd>
        </div>
      ))}
    </dl>
  );
}
