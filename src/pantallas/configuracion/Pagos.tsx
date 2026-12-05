import { Plus, Trash } from 'lucide-react';
import { useState } from 'react';
import { Boton } from '@/componentes/Boton';
import { Campo } from '@/componentes/Campo';
import { Fila } from '@/componentes/Fila';
import { Insignia } from '@/componentes/Insignia';
import { Panel } from '@/componentes/Panel';
import { Pantalla } from '@/componentes/Pantalla';
import { useConfig } from '@/datos/consultas';
import { guardarConfig } from '@/datos/escrituras';
import type { ConfigGeneral, CuentaBancaria } from '@/dominio/tipos';
import { ColumnasAjustes } from './componentes/ColumnasAjustes';
import { FilaInterruptor, PanelFilas } from './componentes/PanelFilas';
import { BotonGuardar } from './Guardar';

const cuentaNueva = (): CuentaBancaria => ({
  id: crypto.randomUUID(),
  banco: '',
  titular: '',
  clabe: '',
  cuenta: '',
  alias: '',
});

function Formulario({
  config,
  guardar,
}: {
  config: ConfigGeneral;
  guardar: (c: ConfigGeneral) => Promise<unknown>;
}) {
  const [pagos, setPagos] = useState(config.pagos);
  const cambiar = (cambios: Partial<ConfigGeneral['pagos']>) => setPagos((p) => ({ ...p, ...cambios }));
  const cambiarCuenta = (id: string, cambios: Partial<CuentaBancaria>) =>
    cambiar({ cuentas: pagos.cuentas.map((c) => (c.id === id ? { ...c, ...cambios } : c)) });
  const agregar = () => cambiar({ cuentas: [...pagos.cuentas, cuentaNueva()] });

  const cuentas = (
    <Panel
      titulo="Cuentas para transferencia"
      acciones={
        <Boton tamano="chico" onClick={agregar}>
          <Plus aria-hidden size={18} /> Agregar cuenta
        </Boton>
      }
      sinRelleno
      className="lg:w-[480px]"
    >
      {pagos.cuentas.length === 0 ? (
        <div className="flex flex-col items-center gap-1 px-5 py-10 text-center">
          <p className="font-bold">Todavía no hay cuentas</p>
          <p className="text-secundario">Agrega una para mostrar la CLABE al cobrar.</p>
        </div>
      ) : (
        <div className="flex flex-col divide-y divide-divisor">
          {pagos.cuentas.map((c, i) => (
            <fieldset key={c.id} className="flex flex-col gap-3 px-5 pt-3 pb-5">
              <legend className="sr-only">Cuenta {i + 1}</legend>
              <div className="flex items-center justify-between gap-3">
                <span aria-hidden className="font-extrabold">
                  Cuenta {i + 1}
                </span>
                <Boton
                  variante="peligro"
                  tamano="chico"
                  aria-label={`Quitar cuenta ${i + 1}`}
                  onClick={() => cambiar({ cuentas: pagos.cuentas.filter((x) => x.id !== c.id) })}
                >
                  <Trash aria-hidden size={16} /> Quitar cuenta
                </Boton>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Campo
                  etiqueta="Alias"
                  placeholder="Principal"
                  value={c.alias}
                  onChange={(e) => cambiarCuenta(c.id, { alias: e.target.value })}
                />
                <Campo
                  etiqueta="Banco"
                  value={c.banco}
                  onChange={(e) => cambiarCuenta(c.id, { banco: e.target.value })}
                />
                <Campo
                  etiqueta="Titular"
                  className="sm:col-span-2"
                  value={c.titular}
                  onChange={(e) => cambiarCuenta(c.id, { titular: e.target.value })}
                />
                <Campo
                  etiqueta="CLABE"
                  inputMode="numeric"
                  value={c.clabe}
                  onChange={(e) =>
                    cambiarCuenta(c.id, { clabe: e.target.value.replace(/\D/g, '').slice(0, 18) })
                  }
                />
                <Campo
                  etiqueta="Cuenta o tarjeta"
                  inputMode="numeric"
                  value={c.cuenta}
                  onChange={(e) =>
                    cambiarCuenta(c.id, { cuenta: e.target.value.replace(/\D/g, '').slice(0, 20) })
                  }
                />
              </div>
            </fieldset>
          ))}
        </div>
      )}
    </Panel>
  );

  return (
    <Pantalla
      titulo="Pagos"
      detalle="Formas de pago y cuentas para transferencia"
      acciones={
        <BotonGuardar
          alGuardar={async () => {
            const incompleta = pagos.cuentas.find(
              (c) => !c.banco.trim() || !c.titular.trim() || (!c.clabe && !c.cuenta),
            );
            if (incompleta) return 'Cada cuenta necesita banco, titular y CLABE o número de cuenta.';
            if (pagos.cuentas.some((c) => c.clabe && c.clabe.length !== 18))
              return 'La CLABE tiene 18 dígitos.';
            await guardar({ ...config, pagos });
            return null;
          }}
        />
      }
    >
      <ColumnasAjustes lateral={pagos.transferencia && cuentas}>
        <PanelFilas titulo="Formas de pago">
          <Fila etiqueta="Efectivo" descripcion="Siempre está activo.">
            <Insignia tono="exito">Activo</Insignia>
          </Fila>
          <FilaInterruptor
            etiqueta="Tarjeta"
            descripcion="Cobro en terminal externa."
            activo={pagos.tarjeta}
            alCambiar={(tarjeta) => cambiar({ tarjeta })}
          />
          <FilaInterruptor
            etiqueta="Transferencia"
            descripcion="Al cobrar se muestra la cuenta elegida para que el cliente transfiera."
            activo={pagos.transferencia}
            alCambiar={(transferencia) => cambiar({ transferencia })}
          />
          {pagos.transferencia && (
            <FilaInterruptor
              etiqueta="Referencia de transferencia obligatoria"
              descripcion="No deja marcar como pagada sin la referencia."
              activo={pagos.referenciaTransferenciaObligatoria}
              alCambiar={(referenciaTransferenciaObligatoria) =>
                cambiar({ referenciaTransferenciaObligatoria })
              }
            />
          )}
        </PanelFilas>
      </ColumnasAjustes>
    </Pantalla>
  );
}

export function ConfigPagos() {
  const config = useConfig();
  if (!config) return null;
  return <Formulario config={config} guardar={guardarConfig} />;
}
