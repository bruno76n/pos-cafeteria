import { useState } from 'react';
import { Campo } from '@/componentes/Campo';
import { Fila } from '@/componentes/Fila';
import { Pantalla } from '@/componentes/Pantalla';
import { Switch } from '@/componentes/Switch';
import { useConfig } from '@/datos/consultas';
import { guardarConfig } from '@/datos/escrituras';
import type { ConfigGeneral } from '@/dominio/tipos';
import { opcionesComanda, type OpcionesComanda } from '@/impresion/comanda';
import { ColumnasAjustes } from './componentes/ColumnasAjustes';
import { FilaInterruptor, PanelFilas } from './componentes/PanelFilas';
import { BotonGuardar } from './Guardar';
import { VistaPreviaTicket } from './VistaPreviaTicket';

type OpcionesTicket = ConfigGeneral['ticket'];

const CAMPOS: { clave: keyof OpcionesTicket & `mostrar${string}`; texto: string }[] = [
  { clave: 'mostrarLogo', texto: 'Mostrar logo' },
  { clave: 'mostrarDireccion', texto: 'Mostrar dirección' },
  { clave: 'mostrarTelefono', texto: 'Mostrar teléfono' },
  { clave: 'mostrarRFC', texto: 'Mostrar RFC' },
  { clave: 'mostrarCajero', texto: 'Mostrar cajero' },
];

function Formulario({
  config,
  guardar,
}: {
  config: ConfigGeneral;
  guardar: (c: ConfigGeneral) => Promise<unknown>;
}) {
  const [ticket, setTicket] = useState(config.ticket);
  const cambiar = (cambios: Partial<OpcionesTicket>) => setTicket((t) => ({ ...t, ...cambios }));
  const borrador: ConfigGeneral = { ...config, ticket };
  const comanda = opcionesComanda(ticket);
  const cambiarComanda = (cambios: Partial<OpcionesComanda>) =>
    cambiar({ comanda: { ...comanda, ...cambios } });

  return (
    <Pantalla
      titulo="Ticket"
      detalle="Lo que se imprime para el cliente y para cocina"
      acciones={
        <BotonGuardar
          alGuardar={async () => {
            await guardar(borrador);
            return null;
          }}
        />
      }
    >
      <ColumnasAjustes lateral={<VistaPreviaTicket config={borrador} conComanda={comanda.imprimir} />}>
        <PanelFilas titulo="Ticket del cliente">
          {CAMPOS.map((c) => (
            <FilaInterruptor
              key={c.clave}
              etiqueta={c.texto}
              activo={ticket[c.clave] ?? false}
              alCambiar={(v) => cambiar({ [c.clave]: v })}
            />
          ))}
          <FilaInterruptor
            etiqueta="QR con el ticket digital"
            descripcion="El cliente lo escanea y ve su ticket en el celular."
            activo={ticket.mostrarQR ?? false}
            alCambiar={(mostrarQR) => cambiar({ mostrarQR })}
          />
          <div className="py-3">
            <Campo
              etiqueta="Mensaje final"
              placeholder="¡Gracias por tu compra!"
              value={ticket.mensajeFinal}
              maxLength={80}
              onChange={(e) => cambiar({ mensajeFinal: e.target.value })}
            />
          </div>
        </PanelFilas>

        <PanelFilas
          titulo="Comanda de cocina"
          pie={
            <p className="text-etiqueta text-secundario">
              El ancho del papel y la impresión automática se eligen en cada tablet, en Ajustes › Impresora.
            </p>
          }
        >
          <FilaInterruptor
            etiqueta="Imprimir comanda de cocina"
            descripcion="Sale una comanda sin precios con lo que hay que preparar."
            activo={comanda.imprimir}
            alCambiar={(imprimir) => cambiarComanda({ imprimir })}
          />
          {comanda.imprimir && (
            <>
              <Fila etiqueta="Orden de impresión" descripcion="Al cobrar, cuál sale primero">
                <Switch
                  etiqueta="Orden de impresión"
                  valor={comanda.orden}
                  alCambiar={(orden) => cambiarComanda({ orden })}
                  opciones={[
                    { valor: 'cocina', texto: 'Cocina primero' },
                    { valor: 'cliente', texto: 'Cliente primero' },
                  ]}
                />
              </Fila>
              <Fila etiqueta="Copias de la comanda">
                <Switch
                  etiqueta="Copias de la comanda"
                  valor={String(comanda.copias) as '1' | '2' | '3'}
                  alCambiar={(n) => cambiarComanda({ copias: Number(n) })}
                  opciones={(['1', '2', '3'] as const).map((n) => ({ valor: n, texto: n }))}
                />
              </Fila>
            </>
          )}
        </PanelFilas>
      </ColumnasAjustes>
    </Pantalla>
  );
}

export function ConfigTicket() {
  const config = useConfig();
  if (!config) return null;
  return <Formulario config={config} guardar={guardarConfig} />;
}
