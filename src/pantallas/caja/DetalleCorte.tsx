import { ArrowLeft, Printer } from 'lucide-react';
import { Link, useParams } from 'react-router';
import { Boton, clasesBoton } from '@/componentes/Boton';
import { Panel } from '@/componentes/Panel';
import { Pantalla } from '@/componentes/Pantalla';
import { TablaCifras } from '@/componentes/TablaCifras';
import { VistaTicket } from '@/componentes/VistaTicket';
import { useConfig, useTurno } from '@/datos/consultas';
import { formatearDinero } from '@/dominio/dinero';
import { formatearFechaHora } from '@/dominio/fechas';
import { construirTicketCorte } from '@/impresion/ticket';
import { useImpresora } from '@/impresion/usarImpresora';
import { Aviso } from '@/componentes/Aviso';
import { Vacio } from '@/componentes/Vacio';
import { textoDiferencia } from '@/dominio/caja';
import { claseTono } from './diferencia';
import { filasEfectivo, filasVentas } from './filasResumen';

const volver = (
  <Link to="/caja/cortes" className={clasesBoton('secundario')}>
    <ArrowLeft aria-hidden size={18} /> Cortes
  </Link>
);

/** Detalle de un corte: efectivo (esperado, contado y diferencia), ventas, nota y el ticket para reimprimir. */
export function DetalleCorte() {
  const { id } = useParams();
  const turno = useTurno(id);
  const config = useConfig();
  const { imprimir, error, fallo, imprimiendo, columnas } = useImpresora();
  if (turno === undefined || config === undefined) return null;
  if (!turno?.resumen || !config) {
    return (
      <Pantalla titulo="Corte de caja" acciones={volver}>
        <Panel className="mx-auto w-full max-w-xl">
          <Vacio titulo="Este corte no está en la tablet.">
            Puede ser de hace más tiempo del que guarda la tablet. Revisa los cortes en Reportes.
          </Vacio>
        </Panel>
      </Pantalla>
    );
  }
  const r = turno.resumen;
  const dif = textoDiferencia(r.diferencia ?? 0);
  const doc = construirTicketCorte(turno, config, { columnas, reimpresion: true });

  return (
    <Pantalla
      titulo={`Corte ${turno.dispositivoNombre}`}
      detalle={turno.cerradoEn && `Cerrado el ${formatearFechaHora(turno.cerradoEn)}`}
      acciones={
        <>
          {volver}
          <Boton
            variante="primario"
            className="min-h-[52px]"
            disabled={imprimiendo}
            onClick={() => imprimir(doc)}
          >
            <Printer aria-hidden size={18} /> {error ? 'Reintentar' : 'Reimprimir'}
          </Boton>
        </>
      }
    >
      {error && (
        <Aviso tono="error" rol="alert" ayuda={fallo?.ayuda}>
          {error}
        </Aviso>
      )}
      <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex min-w-0 flex-col gap-3">
          <Panel titulo="Diferencia" etiqueta="Diferencia del corte">
            <div className="flex flex-col gap-2">
              <p className={`cifras text-total leading-tight font-extrabold ${claseTono(dif.tono)}`}>
                {dif.texto}
              </p>
              <p className="text-secundario">
                Se contaron {formatearDinero(r.efectivoContado ?? 0)} de {formatearDinero(r.efectivoEsperado)}{' '}
                que debía haber.
              </p>
              {turno.nota && (
                <p className="mt-2 rounded-boton bg-fondo px-4 py-3">
                  <span className="font-bold">Nota:</span> {turno.nota}
                </p>
              )}
            </div>
          </Panel>
          <div className="grid items-start gap-3 xl:grid-cols-2">
            <Panel titulo="Efectivo en caja">
              <TablaCifras
                className="-my-2.5"
                filas={[
                  ...filasEfectivo(r),
                  { etiqueta: 'Efectivo esperado', valor: formatearDinero(r.efectivoEsperado), fuerte: true },
                  {
                    etiqueta: 'Efectivo contado',
                    valor: formatearDinero(r.efectivoContado ?? 0),
                    fuerte: true,
                  },
                ]}
              />
            </Panel>
            <Panel titulo="Ventas del turno">
              <TablaCifras className="-my-2.5" filas={filasVentas(r)} />
            </Panel>
          </div>
          <Panel titulo="Turno">
            <TablaCifras
              className="-my-2.5"
              filas={[
                {
                  etiqueta: 'Abrió',
                  valor: `${turno.abiertoPor.nombre} · ${formatearFechaHora(turno.abiertoEn)}`,
                },
                {
                  etiqueta: 'Cerró',
                  valor: `${turno.cerradoPor?.nombre ?? '—'} · ${
                    turno.cerradoEn ? formatearFechaHora(turno.cerradoEn) : '—'
                  }`,
                },
              ]}
            />
          </Panel>
        </div>
        <Panel titulo="Ticket del corte" detalle="Con la marca de reimpresión">
          <VistaTicket doc={doc} />
        </Panel>
      </div>
    </Pantalla>
  );
}
