import type { ReactNode } from 'react';
import { EncabezadoPantalla } from './Shell';

/** Contenedor de una pantalla: su título y acciones van a la barra superior del Shell. */
export function Pantalla({
  titulo,
  detalle,
  acciones,
  children,
  className = '',
}: {
  titulo: string;
  detalle?: ReactNode;
  acciones?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    // Los hijos no se encogen: la pantalla hace scroll (si no, lo que tiene overflow se aplasta a 0 de alto).
    <section className={`flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4 [&>*]:shrink-0 ${className}`}>
      <EncabezadoPantalla titulo={titulo} detalle={detalle} acciones={acciones} />
      {children}
    </section>
  );
}
