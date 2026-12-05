import { Coffee } from 'lucide-react';

const TAMANOS = {
  // Caja, radio, letra del nombre en dos renglones y de las iniciales.
  barra: { caja: 'size-10 rounded-boton', nombre: 'text-[8.5px]', iniciales: 'text-[13px]', icono: 18 },
  normal: { caja: 'size-12 rounded-boton', nombre: 'text-[10px]', iniciales: 'text-[16px]', icono: 22 },
  grande: { caja: 'size-16 rounded-bloque', nombre: 'text-[13px]', iniciales: 'text-[21px]', icono: 28 },
} as const;

/**
 * Logo de la dirección B: cuadro negro con el nombre del negocio en dos renglones (o sus
 * iniciales si no cabe). Sin nombre (antes de iniciar sesión), una taza.
 */
export function Marca({
  nombre,
  tamano = 'normal',
  decorativa = false,
  className = '',
}: {
  nombre?: string | null;
  /** barra: 40 px (barra superior); normal: 48 px; grande: 64 px (PIN y acceso). */
  tamano?: 'barra' | 'normal' | 'grande';
  /** El nombre ya está escrito al lado: el logo no se anuncia. */
  decorativa?: boolean;
  className?: string;
}) {
  const t = TAMANOS[tamano];
  const palabras = (nombre ?? '').trim().split(/\s+/).filter(Boolean);
  const cabe = palabras.length > 0 && palabras.length <= 2 && palabras.every((p) => p.length <= 7);
  const iniciales = palabras
    .map((p) => p[0])
    .join('')
    .slice(0, 3);
  return (
    <span
      role={decorativa ? undefined : 'img'}
      aria-label={decorativa ? undefined : nombre?.trim() || 'POS Cafetería'}
      aria-hidden={decorativa || undefined}
      className={`grid shrink-0 place-items-center bg-tinta text-center leading-[1.05] font-extrabold text-superficie uppercase ${t.caja} ${cabe ? t.nombre : t.iniciales} ${className}`}
    >
      {palabras.length === 0 ? (
        <Coffee aria-hidden size={t.icono} strokeWidth={2} />
      ) : (
        <span aria-hidden>
          {(cabe ? palabras : [iniciales]).map((p, i) => (
            <span key={i} className="block">
              {p}
            </span>
          ))}
        </span>
      )}
    </span>
  );
}
