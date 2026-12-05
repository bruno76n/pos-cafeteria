import type { ReactNode } from 'react';
import { Panel } from '@/componentes/Panel';
import { VistaTicket } from '@/componentes/VistaTicket';
import { useCategorias, useProductos, useVentaReciente } from '@/datos/consultas';
import { useConfigImpresora } from '@/datos/impresora';
import { etiquetaComanda, numeroDeCuenta } from '@/dominio/cuentas';
import type { ConfigGeneral } from '@/dominio/tipos';
import { construirComanda, datosDeVenta } from '@/impresion/comanda';
import { columnasDeImpresora } from '@/impresion/configImpresora';
import { ticketDeVenta, type TicketDocumento } from '@/impresion/ticket';
import { ventaDeMuestra } from './muestra';

/**
 * Ticket del cliente y comanda de cocina de la venta más reciente (o de una de muestra) con la
 * configuración que se está editando, al ancho de la impresora de esta tablet. `undefined`
 * mientras se lee la base local; `comanda` es null si nada de la venta va a cocina.
 */
export function useMuestrasImpresion(config: ConfigGeneral | undefined | null) {
  const reciente = useVentaReciente();
  const productos = useProductos();
  const categorias = useCategorias();
  const impresora = useConfigImpresora();
  if (!config || reciente === undefined || !productos || !categorias || !impresora) return undefined;
  const venta = reciente ?? ventaDeMuestra(config, productos, categorias);
  const columnas = columnasDeImpresora(impresora);
  const datosComanda = {
    ...datosDeVenta(venta),
    titulo: [numeroDeCuenta({ numero: venta.cuentaNumero ?? 12 }), etiquetaComanda(1)],
  };
  return {
    ancho: impresora.ancho,
    ticket: ticketDeVenta(venta, config, { columnas }),
    comanda: construirComanda(datosComanda, config, { columnas }),
  };
}

/**
 * Panel derecho con un ticket o una comanda como se imprime. Es un `aside` con nombre (las pruebas
 * y los lectores de pantalla lo encuentran como "Vista previa del ticket").
 */
export function PanelVistaPrevia({
  etiqueta,
  etiquetaDoc = etiqueta,
  titulo,
  detalle,
  acciones,
  doc,
  vacio,
}: {
  etiqueta: string;
  /** Nombre del papel (role="document"); por defecto, el del panel. */
  etiquetaDoc?: string;
  titulo: ReactNode;
  detalle?: ReactNode;
  acciones?: ReactNode;
  doc: TicketDocumento | null;
  /** Texto si no hay documento (p. ej. nada va a cocina). */
  vacio?: ReactNode;
}) {
  return (
    <aside aria-label={etiqueta}>
      <Panel titulo={titulo} detalle={detalle} acciones={acciones}>
        {doc ? (
          <VistaTicket doc={doc} etiqueta={etiquetaDoc} />
        ) : (
          <p className="max-w-[32ch] py-6 text-center text-secundario">{vacio}</p>
        )}
      </Panel>
    </aside>
  );
}

/** Vista previa en vivo del ticket del cliente (y de la comanda, en Ajustes › Ticket). */
export function VistaPreviaTicket({
  config,
  conComanda = false,
}: {
  config: ConfigGeneral;
  /** Muestra también la comanda de cocina (solo donde se configura). */
  conComanda?: boolean;
}) {
  const muestras = useMuestrasImpresion(config);
  if (!muestras) return null;
  const detalle = `Papel de ${muestras.ancho} mm`;
  return (
    <>
      <PanelVistaPrevia
        etiqueta="Vista previa del ticket"
        titulo={conComanda ? 'Ticket del cliente' : 'Vista previa'}
        detalle={detalle}
        doc={muestras.ticket}
      />
      {conComanda && (
        <PanelVistaPrevia
          etiqueta="Vista previa de la comanda de cocina"
          etiquetaDoc="Vista previa de la comanda"
          titulo="Comanda de cocina"
          detalle={detalle}
          doc={muestras.comanda}
          vacio="Esta venta no tiene productos que vayan a cocina."
        />
      )}
    </>
  );
}
