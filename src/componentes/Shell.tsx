import { Ellipsis, type LucideIcon } from 'lucide-react';
import { createContext, useContext, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { NavLink } from 'react-router';
import { Hoja } from './Hoja';

export interface EnlaceRiel {
  a: string;
  nombre: string;
  icono: LucideIcon;
  /** Número sobre el ícono (p. ej. cuentas abiertas). */
  insignia?: number;
  /** Texto de la insignia para lectores de pantalla ("3 cuentas abiertas"). */
  textoInsignia?: string;
  /** En vertical va en la barra inferior (las demás, en "Más"). */
  principal?: boolean;
}

const HuecoBarra = createContext<HTMLElement | null>(null);

/** Logo: cuadro negro de 40 px con el nombre del negocio en dos renglones (o sus iniciales). */
function Marca({ nombre }: { nombre: string }) {
  const palabras = nombre.trim().split(/\s+/).filter(Boolean);
  const cabe = palabras.length > 0 && palabras.length <= 2 && palabras.every((p) => p.length <= 7);
  const texto = cabe
    ? palabras
    : [
        palabras
          .map((p) => p[0])
          .join('')
          .slice(0, 3),
      ];
  return (
    <span
      aria-hidden
      className={`mr-2 grid size-10 shrink-0 place-items-center rounded-boton bg-tinta text-center leading-[1.05] font-extrabold text-superficie uppercase ${cabe ? 'text-[8.5px]' : 'text-[13px]'}`}
    >
      <span>
        {texto.map((p, i) => (
          <span key={i} className="block">
            {p}
          </span>
        ))}
      </span>
    </span>
  );
}

const claseRiel = ({ isActive }: { isActive: boolean }) =>
  `relative flex h-[60px] w-[66px] shrink-0 flex-col items-center justify-center gap-[3px] rounded-[14px] text-[11px] leading-tight font-semibold ${
    isActive ? 'bg-pantano-suave text-pantano' : 'text-secundario active:bg-fondo'
  }`;

function Enlace({ e, alTocar }: { e: EnlaceRiel; alTocar?: () => void }) {
  const Icono = e.icono;
  return (
    <NavLink to={e.a} className={claseRiel} onClick={alTocar}>
      <span className="relative">
        <Icono aria-hidden size={20} strokeWidth={1.9} />
        {e.insignia !== undefined && e.insignia > 0 && (
          <span
            aria-label={e.textoInsignia}
            className="cifras absolute -top-2 -right-3.5 min-w-[18px] rounded-full bg-ambar px-1 text-center text-[10.5px] leading-[18px] font-extrabold text-tinta"
          >
            {e.insignia}
          </span>
        )}
      </span>
      <span>{e.nombre}</span>
    </NavLink>
  );
}

/** Barra inferior en vertical: cinco accesos y el resto en "Más". */
function BarraInferior({ enlaces }: { enlaces: EnlaceRiel[] }) {
  const [masAbierto, setMasAbierto] = useState(false);
  const principales = enlaces.filter((e) => e.principal);
  const resto = enlaces.filter((e) => !e.principal);
  return (
    <nav aria-label="Secciones" className="hidden border-t border-borde bg-superficie p-1 portrait:flex">
      <div className="grid flex-1 auto-cols-fr grid-flow-col justify-items-center gap-1">
        {principales.map((e) => (
          <Enlace key={e.a} e={e} />
        ))}
        {resto.length > 0 && (
          <button
            type="button"
            className={claseRiel({ isActive: false })}
            onClick={() => setMasAbierto(true)}
          >
            <Ellipsis aria-hidden size={20} />
            <span>Más</span>
          </button>
        )}
      </div>
      {masAbierto && (
        <Hoja titulo="Más secciones" alCerrar={() => setMasAbierto(false)}>
          <div className="grid grid-cols-4 justify-items-center gap-2">
            {resto.map((e) => (
              <Enlace key={e.a} e={e} alTocar={() => setMasAbierto(false)} />
            ))}
          </div>
        </Hoja>
      )}
    </nav>
  );
}

/**
 * Marco de la app (dirección B): barra superior blanca de 64 px (logo, hueco para la pantalla y lo
 * que va a la derecha) y riel blanco de 84 px con las secciones; en vertical, barra inferior.
 * Cada pantalla pone su título y acciones (o las pestañas de cuentas) con `EncabezadoPantalla`.
 */
export function Shell({
  negocio,
  enlaces,
  derecha,
  avisos,
  children,
}: {
  negocio: string;
  enlaces: EnlaceRiel[];
  /** Al extremo derecho de la barra (conexión, usuario). */
  derecha?: ReactNode;
  /** Avisos de ancho completo debajo de la barra. */
  avisos?: ReactNode;
  children: ReactNode;
}) {
  const [hueco, setHueco] = useState<HTMLElement | null>(null);
  return (
    <HuecoBarra.Provider value={hueco}>
      <div className="flex h-full flex-col bg-fondo">
        <header className="relative flex h-16 shrink-0 items-center gap-3 border-b border-borde bg-superficie px-4">
          <Marca nombre={negocio} />
          <span className="sr-only">{negocio}</span>
          <div ref={setHueco} className="flex h-full min-w-0 flex-1 items-center gap-2" />
          {derecha && <div className="flex shrink-0 items-center gap-2">{derecha}</div>}
        </header>
        {avisos}
        <div className="flex min-h-0 flex-1">
          <nav
            aria-label="Secciones"
            className="flex w-[84px] shrink-0 flex-col items-center gap-1.5 overflow-y-auto border-r border-borde bg-superficie py-3 portrait:hidden"
          >
            {enlaces.map((e) => (
              <Enlace key={e.a} e={e} />
            ))}
          </nav>
          <main className="relative flex min-h-0 min-w-0 flex-1 flex-col">{children}</main>
        </div>
        <BarraInferior enlaces={enlaces} />
      </div>
    </HuecoBarra.Provider>
  );
}

/**
 * Lo que la pantalla muestra en la barra superior: título, detalle y acciones, o lo que se pase
 * como hijos (las pestañas de cuentas en Orden). Fuera del Shell se dibuja en su lugar.
 */
export function EncabezadoPantalla({
  titulo,
  detalle,
  acciones,
  children,
}: {
  titulo?: ReactNode;
  detalle?: ReactNode;
  acciones?: ReactNode;
  children?: ReactNode;
}) {
  const hueco = useContext(HuecoBarra);
  const contenido = children ?? (
    <>
      {titulo && <h1 className="truncate text-seccion font-extrabold">{titulo}</h1>}
      {detalle && <span className="truncate text-etiqueta text-secundario">{detalle}</span>}
      {acciones && <div className="ml-auto flex shrink-0 items-center gap-2">{acciones}</div>}
    </>
  );
  if (!hueco) return <div className="flex min-h-16 items-center gap-3 px-4">{contenido}</div>;
  return createPortal(contenido, hueco);
}
