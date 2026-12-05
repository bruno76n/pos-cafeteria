import { useEffect, useState } from 'react';
import { TecladoPin } from '@/componentes/TecladoPin';
import { useConfig, useDispositivoActual, useUsuarios } from '@/datos/consultas';
import { buscarUsuarioPorPin } from '@/dominio/pin';
import { useSesion } from '@/estado/sesion';
import { Marca } from '@/componentes/Marca';
import { PantallaCentrada } from './componentes/PantallaCentrada';

/** "viernes 4 de diciembre" en la zona del negocio. */
function fechaLarga(fecha: Date, zona: string) {
  return new Intl.DateTimeFormat('es-MX', { weekday: 'long', day: 'numeric', month: 'long', timeZone: zona })
    .format(fecha)
    .replace(',', '');
}

/** La fecha de hoy, al minuto (la pantalla de bloqueo puede quedarse abierta toda la noche). */
function useHoy() {
  const [hoy, setHoy] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setHoy(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);
  return hoy;
}

/** Pantalla de bloqueo: el PIN identifica al usuario. */
export function Bloqueo() {
  const config = useConfig();
  const dispositivo = useDispositivoActual();
  const usuarios = useUsuarios();
  const entrar = useSesion((s) => s.entrar);
  const hoy = useHoy();

  async function verificar(pin: string) {
    const usuario = await buscarUsuarioPorPin(usuarios ?? [], pin);
    if (usuario) entrar(usuario.id);
    return Boolean(usuario);
  }

  const fecha = fechaLarga(hoy, config?.zonaHoraria ?? 'America/Mexico_City');
  return (
    <PantallaCentrada ancho="max-w-[340px]" className="items-center gap-4">
      <Marca nombre={config?.negocio.nombre} tamano="grande" />
      <div className="mb-2 flex flex-col items-center gap-1 text-center">
        <h1 className="text-seccion font-extrabold">Escribe tu PIN</h1>
        <p className="text-etiqueta text-secundario">
          {dispositivo?.nombre ? `${dispositivo.nombre} · ${fecha}` : fecha}
        </p>
      </div>
      <TecladoPin verificar={verificar} />
    </PantallaCentrada>
  );
}
