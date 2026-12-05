import { Printer } from 'lucide-react';
import { Boton } from '@/componentes/Boton';
import { Panel } from '@/componentes/Panel';
import { Pantalla } from '@/componentes/Pantalla';
import { TablaCifras } from '@/componentes/TablaCifras';
import { VistaTicket } from '@/componentes/VistaTicket';
import { useConfig } from '@/datos/consultas';
import { formatearDinero } from '@/dominio/dinero';
import { formatearHora } from '@/dominio/fechas';
import type { Turno } from '@/dominio/tipos';
import { construirTicketCorte } from '@/impresion/ticket';
import { useImpresora } from '@/impresion/usarImpresora';
import { Aviso } from '@/componentes/Aviso';
import { PasosCierre } from './componentes/PasosCierre';
import { textoDiferencia } from '@/dominio/caja';
import { claseTono } from './diferencia';

/** Último paso del cierre: "Caja cerrada. Diferencia: …", el corte en papel e "Imprimir corte". */
export function CorteCerrado({ turno, alSalir }: { turno: Turno; alSalir: () => void }) {
  const config = useConfig();
  const { imprimir, error, fallo, imprimiendo, columnas } = useImpresora();
  const r = turno.resumen;
  const diferencia = textoDiferencia(r?.diferencia ?? 0);
  const doc = config && r ? construirTicketCorte(turno, config, { columnas }) : null;

  return (
    <Pantalla
      titulo="Corte de caja"
      detalle={`${turno.dispositivoNombre} · ${turno.abiertoPor.nombre} de ${formatearHora(turno.abiertoEn)} a ${
        turno.cerradoEn ? formatearHora(turno.cerradoEn) : ''
      }`}
    >
      <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_380px]">
        <Panel etiqueta="Resultado del cierre">
          <div className="flex flex-col gap-6">
            <PasosCierre paso={4} />
            <div className="flex flex-col gap-1">
              <p role="status" className="text-seccion font-extrabold">
                Caja cerrada. Diferencia:{' '}
                <span className={claseTono(diferencia.tono)}>
                  {diferencia.texto.toLocaleLowerCase('es-MX')}
                </span>
                .
              </p>
              {turno.nota && <p className="text-secundario">Nota: {turno.nota}</p>}
            </div>
            {r && (
              <TablaCifras
                filas={[
                  { etiqueta: 'Efectivo esperado', valor: formatearDinero(r.efectivoEsperado) },
                  { etiqueta: 'Efectivo contado', valor: formatearDinero(r.efectivoContado ?? 0) },
                  { etiqueta: 'Diferencia', valor: diferencia.texto, fuerte: true, tono: diferencia.tono },
                  { etiqueta: `Ventas (${r.ventas})`, valor: formatearDinero(r.totalVendido) },
                ]}
              />
            )}
            {error && (
              <Aviso tono="error" rol="alert" ayuda={fallo?.ayuda}>
                {error}
              </Aviso>
            )}
            <div className="flex flex-wrap gap-2">
              <Boton
                variante="primario"
                tamano="grande"
                className="min-w-56"
                disabled={!doc || imprimiendo}
                onClick={() => doc && imprimir(doc)}
              >
                <Printer aria-hidden />{' '}
                {imprimiendo ? 'Imprimiendo…' : error ? 'Reintentar' : 'Imprimir corte'}
              </Boton>
              <Boton tamano="grande" onClick={alSalir}>
                Ir a Caja
              </Boton>
            </div>
          </div>
        </Panel>
        {doc && (
          <Panel titulo="Ticket del corte" detalle="Así sale en papel">
            <VistaTicket doc={doc} />
          </Panel>
        )}
      </div>
    </Pantalla>
  );
}
