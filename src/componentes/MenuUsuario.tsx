import { Lock, UserRound } from 'lucide-react';
import { MenuDesplegable } from './MenuAcciones';

/** Usuario activo en la barra superior, con "Cambiar usuario" y "Bloquear". */
export function MenuUsuario({
  nombre,
  rol,
  alCambiarUsuario,
  alBloquear,
}: {
  nombre: string;
  rol: string;
  alCambiarUsuario: () => void;
  alBloquear: () => void;
}) {
  return (
    <MenuDesplegable
      disparador={
        <>
          <span aria-hidden className="grid size-8 place-items-center rounded-full bg-pista text-etiqueta">
            {nombre.slice(0, 2).toUpperCase()}
          </span>
          <span className="max-w-36 truncate">{nombre}</span>
        </>
      }
      claseDisparador={() => 'flex min-h-12 items-center gap-2 rounded-boton px-2 font-bold active:bg-fondo'}
      encabezado={`${nombre} · ${rol}`}
      acciones={[
        { texto: 'Cambiar usuario', icono: <UserRound aria-hidden size={20} />, alTocar: alCambiarUsuario },
        { texto: 'Bloquear', icono: <Lock aria-hidden size={20} />, alTocar: alBloquear },
      ]}
    />
  );
}
