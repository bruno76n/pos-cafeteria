import { colorDeGrupo } from '@/estilos/paleta';

/** Muestra del color de un grupo del menú (decorativa): el fondo del par con un filo de su tinta. */
export function MuestraColor({
  color,
  className = 'size-4 rounded-[5px]',
}: {
  color: string;
  className?: string;
}) {
  const par = colorDeGrupo(color);
  return (
    <span
      aria-hidden
      className={`inline-block shrink-0 ${className}`}
      style={{ background: par.fondo, boxShadow: `inset 0 0 0 1px ${par.texto}2e` }}
    />
  );
}
