import { estilosTicket, ticketAHTML } from '@/impresion/html';
import type { TicketDocumento } from '@/impresion/ticket';

/** Ticket o comanda como se imprime: papel blanco con letra monoespaciada. */
export function VistaTicket({
  doc,
  className = '',
  etiqueta = 'Vista previa del ticket',
}: {
  doc: TicketDocumento;
  className?: string;
  etiqueta?: string;
}) {
  return (
    <div className={`overflow-x-auto rounded-boton bg-white p-4 text-[#222] shadow-anillo ${className}`}>
      <style>{estilosTicket(doc, '.vista-ticket')}</style>
      <div
        className="vista-ticket mx-auto font-mono text-[12.5px]"
        role="document"
        aria-label={etiqueta}
        dangerouslySetInnerHTML={{ __html: ticketAHTML(doc) }}
      />
    </div>
  );
}
