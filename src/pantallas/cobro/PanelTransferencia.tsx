import { useState, type ReactNode } from 'react';
import { Boton } from '@/componentes/Boton';
import { Campo } from '@/componentes/Campo';
import { CampoDinero } from '@/componentes/CampoDinero';
import { Fila } from '@/componentes/Fila';
import { Switch } from '@/componentes/Switch';
import type { NuevoPago } from '@/dominio/cobro';
import type { Centavos } from '@/dominio/dinero';
import type { CuentaBancaria } from '@/dominio/tipos';
import { CAMPO_GRANDE, CLASES_ACCION, CuerpoMetodo } from './componentes/CuerpoMetodo';

/** CLABE en grupos de 4 para dictarla fácil. */
const enGrupos = (texto: string) => texto.replace(/\s/g, '').replace(/(.{4})(?=.)/g, '$1 ');

/** Datos bancarios para dictar (banco, titular, CLABE), monto, referencia y "Marcar como pagada". */
export function PanelTransferencia({
  pendiente,
  cuentas,
  referenciaObligatoria,
  alPagar,
  aviso,
}: {
  pendiente: Centavos;
  cuentas: CuentaBancaria[];
  referenciaObligatoria: boolean;
  alPagar: (pago: NuevoPago) => void;
  /** Error del pago (arriba del botón). */
  aviso?: ReactNode;
}) {
  const [cuentaId, setCuentaId] = useState(cuentas[0]?.id ?? '');
  const [monto, setMonto] = useState<Centavos | null>(pendiente);
  const [referencia, setReferencia] = useState('');
  const cuenta = cuentas.find((c) => c.id === cuentaId);

  return (
    <CuerpoMetodo
      aviso={aviso}
      accion={
        <Boton
          variante="dinero"
          tamano="enorme"
          className={CLASES_ACCION}
          disabled={!monto}
          onClick={() =>
            monto && alPagar({ metodo: 'transferencia', monto, referencia, cuentaId: cuenta?.id })
          }
        >
          Marcar como pagada
        </Boton>
      }
    >
      {cuentas.length > 1 && (
        <Switch
          etiquetaVisible
          etiqueta="Cuenta"
          valor={cuentaId}
          alCambiar={setCuentaId}
          opciones={cuentas.map((c) => ({ valor: c.id, texto: c.alias || c.banco }))}
        />
      )}
      {cuenta ? (
        <div className="flex flex-col gap-1.5">
          <h3 className="text-etiqueta font-bold text-tenue">Datos para la transferencia</h3>
          <div className="rounded-bloque px-4 shadow-anillo">
            <Fila etiqueta="Banco">
              <span className="font-bold">{cuenta.banco}</span>
            </Fila>
            <Fila etiqueta="Titular">
              <span className="font-bold">{cuenta.titular}</span>
            </Fila>
            {cuenta.clabe && (
              <Fila etiqueta="CLABE">
                <span className="text-seccion font-extrabold tracking-wide">{enGrupos(cuenta.clabe)}</span>
              </Fila>
            )}
            {cuenta.cuenta && (
              <Fila etiqueta="Cuenta o tarjeta">
                <span className="text-seccion font-extrabold tracking-wide">{enGrupos(cuenta.cuenta)}</span>
              </Fila>
            )}
          </div>
        </div>
      ) : (
        <p className="rounded-boton bg-aviso-fondo px-4 py-3 font-semibold text-aviso">
          No hay cuentas bancarias configuradas. Agrégalas en Ajustes › Pagos.
        </p>
      )}
      <div className="grid gap-4 pt-1 sm:grid-cols-2">
        <CampoDinero etiqueta="Monto" valor={monto} alCambiar={setMonto} className={CAMPO_GRANDE} />
        <Campo
          etiqueta={referenciaObligatoria ? 'Referencia' : 'Referencia (opcional)'}
          value={referencia}
          maxLength={40}
          className={CAMPO_GRANDE}
          onChange={(e) => setReferencia(e.target.value)}
        />
      </div>
    </CuerpoMetodo>
  );
}
