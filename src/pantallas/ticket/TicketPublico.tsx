import { useParams } from 'react-router';
import { Boton } from '@/componentes/Boton';
import { Panel } from '@/componentes/Panel';
import { VistaTicket } from '@/componentes/VistaTicket';
import { useTicketPublico } from '@/datos/ticketPublico';
import { formatearFechaHora } from '@/dominio/fechas';
import { construirTicketVenta } from '@/impresion/ticket';

/** Ticket digital que ve el cliente al escanear el QR (sin sesión): el ticket en un Panel centrado. */
export function TicketPublico() {
  const { id } = useParams();
  const estado = useTicketPublico(id);
  return (
    <main className="flex min-h-full justify-center overflow-y-auto bg-fondo px-4 py-8">
      <div className="flex w-full max-w-[26rem] flex-col gap-4">
        {estado.tipo === 'listo' ? (
          <>
            <header className="flex flex-col items-center gap-0.5 text-center">
              <h1 className="text-pantalla font-extrabold">Ticket {estado.ticket.venta.folio}</h1>
              <p className="cifras text-secundario">
                {estado.ticket.config.negocio.nombre} ·{' '}
                {formatearFechaHora(estado.ticket.venta.fecha, estado.ticket.config.zonaHoraria)}
              </p>
            </header>
            <Panel etiqueta="Ticket" className="w-full">
              <VistaTicket
                doc={construirTicketVenta(estado.ticket.venta, estado.ticket.config)}
                className="mx-auto w-fit max-w-full"
              />
            </Panel>
          </>
        ) : (
          <Panel etiqueta="Ticket" className="mt-[12vh] w-full">
            <div role={estado.tipo === 'error' ? 'alert' : 'status'} className="py-8 text-center">
              {estado.tipo === 'cargando' ? (
                <p className="text-secundario">Cargando ticket…</p>
              ) : (
                <div className="flex flex-col items-center gap-4">
                  <p className="font-bold">{estado.mensaje}</p>
                  <Boton onClick={() => location.reload()}>Volver a intentar</Boton>
                </div>
              )}
            </div>
          </Panel>
        )}
      </div>
    </main>
  );
}
