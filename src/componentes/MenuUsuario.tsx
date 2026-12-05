import { Lock, UserRound } from 'lucide-react';
import { useState } from 'react';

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
  const [abierto, setAbierto] = useState(false);
  const opcion = 'flex min-h-12 w-full items-center gap-3 px-4 text-left font-semibold active:bg-fondo';
  return (
    <div className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={abierto}
        onClick={() => setAbierto((a) => !a)}
        className="flex min-h-12 items-center gap-2 rounded-boton px-2 font-bold active:bg-fondo"
      >
        <span aria-hidden className="grid size-8 place-items-center rounded-full bg-pista text-etiqueta">
          {nombre.slice(0, 2).toUpperCase()}
        </span>
        <span className="max-w-36 truncate">{nombre}</span>
      </button>
      {abierto && (
        <>
          <div className="fixed inset-0 z-30" onPointerDown={() => setAbierto(false)} />
          <div
            role="menu"
            className="absolute top-full right-0 z-40 mt-1 w-60 overflow-hidden rounded-boton bg-superficie text-tinta shadow-[0_0_0_1px_var(--color-borde),0_12px_32px_#0000001f]"
          >
            <p className="border-b border-borde px-4 py-3 text-etiqueta text-secundario">
              {nombre} · {rol}
            </p>
            <button type="button" role="menuitem" className={opcion} onClick={alCambiarUsuario}>
              <UserRound aria-hidden size={20} /> Cambiar usuario
            </button>
            <button type="button" role="menuitem" className={opcion} onClick={alBloquear}>
              <Lock aria-hidden size={20} /> Bloquear
            </button>
          </div>
        </>
      )}
    </div>
  );
}
