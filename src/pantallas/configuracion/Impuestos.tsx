import { useState } from 'react';
import { Pantalla } from '@/componentes/Pantalla';
import { useConfig } from '@/datos/consultas';
import { guardarConfig } from '@/datos/escrituras';
import type { ConfigGeneral } from '@/dominio/tipos';
import { ColumnasAjustes } from './componentes/ColumnasAjustes';
import { FilaCampo } from './componentes/FilaCampo';
import { FilaInterruptor, PanelFilas } from './componentes/PanelFilas';
import { BotonGuardar } from './Guardar';
import { VistaPreviaTicket } from './VistaPreviaTicket';

const numero = (texto: string) => Number(texto.replace(',', '.'));

function Formulario({
  config,
  guardar,
}: {
  config: ConfigGeneral;
  guardar: (c: ConfigGeneral) => Promise<unknown>;
}) {
  const [ventas, setVentas] = useState(config.ventas);
  const [tasa, setTasa] = useState(String(Math.round(config.ventas.tasaIVA * 10000) / 100));
  const [tope, setTope] = useState(String(config.ventas.descuentoMaximoPorcentaje));
  const cambiar = (cambios: Partial<ConfigGeneral['ventas']>) => setVentas((v) => ({ ...v, ...cambios }));
  const tasaValida = numero(tasa) >= 0 && numero(tasa) <= 100;
  const borrador: ConfigGeneral = {
    ...config,
    ventas: { ...ventas, tasaIVA: tasaValida ? numero(tasa) / 100 : ventas.tasaIVA },
  };

  return (
    <Pantalla
      titulo="Impuestos y descuentos"
      acciones={
        <BotonGuardar
          alGuardar={async () => {
            if (!tasaValida) return 'Escribe una tasa de IVA entre 0 y 100.';
            const maximo = Number(tope);
            if (!(maximo >= 0 && maximo <= 100)) return 'El descuento máximo va de 0 a 100 %.';
            await guardar({ ...borrador, ventas: { ...borrador.ventas, descuentoMaximoPorcentaje: maximo } });
            return null;
          }}
        />
      }
    >
      <ColumnasAjustes lateral={<VistaPreviaTicket config={borrador} />}>
        <PanelFilas titulo="IVA">
          <FilaInterruptor
            etiqueta="Los precios incluyen IVA"
            descripcion="Si no, el IVA se suma al total de cada venta."
            activo={ventas.preciosIncluyenIVA}
            alCambiar={(preciosIncluyenIVA) => cambiar({ preciosIncluyenIVA })}
          />
          <FilaCampo
            etiqueta="Tasa de IVA (%)"
            inputMode="decimal"
            value={tasa}
            onChange={(e) => setTasa(e.target.value.replace(/[^\d.,]/g, ''))}
            error={tasaValida ? null : 'Escribe un porcentaje entre 0 y 100.'}
          />
          <FilaInterruptor
            etiqueta="Mostrar desglose de IVA en el ticket"
            activo={ventas.mostrarDesgloseIVA}
            alCambiar={(mostrarDesgloseIVA) => cambiar({ mostrarDesgloseIVA })}
          />
        </PanelFilas>
        <PanelFilas titulo="Descuentos">
          <FilaInterruptor
            etiqueta="Permitir descuentos"
            descripcion="Con el permiso «Aplicar descuentos»; sin él, se pide autorización."
            activo={ventas.descuentosPermitidos}
            alCambiar={(descuentosPermitidos) => cambiar({ descuentosPermitidos })}
          />
          <FilaCampo
            etiqueta="Descuento máximo (%)"
            descripcion="Tope de cada venta, también si el descuento es en monto."
            inputMode="numeric"
            disabled={!ventas.descuentosPermitidos}
            value={tope}
            onChange={(e) => setTope(e.target.value.replace(/\D/g, '').slice(0, 3))}
          />
        </PanelFilas>
      </ColumnasAjustes>
    </Pantalla>
  );
}

export function ConfigImpuestos() {
  const config = useConfig();
  if (!config) return null;
  return <Formulario config={config} guardar={guardarConfig} />;
}
