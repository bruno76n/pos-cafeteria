import { CreditCard } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Boton } from '@/componentes/Boton';
import { Campo } from '@/componentes/Campo';
import { CampoDinero } from '@/componentes/CampoDinero';
import type { NuevoPago } from '@/dominio/cobro';
import { formatearDinero, type Centavos } from '@/dominio/dinero';
import { CAMPO_GRANDE, CLASES_ACCION, CuerpoMetodo } from './componentes/CuerpoMetodo';

/**
 * Cobrar en la terminal bancaria: el monto (por defecto lo pendiente; menos si se combina con otro
 * método), la referencia opcional y "Pagado con tarjeta" cuando la terminal dice aprobado.
 */
export function PanelTarjeta({
  pendiente,
  alPagar,
  aviso,
}: {
  pendiente: Centavos;
  alPagar: (pago: NuevoPago) => void;
  /** Error del pago (arriba del botón). */
  aviso?: ReactNode;
}) {
  const [monto, setMonto] = useState<Centavos | null>(pendiente);
  const [referencia, setReferencia] = useState('');
  return (
    <CuerpoMetodo
      aviso={aviso}
      accion={
        <Boton
          variante="dinero"
          tamano="enorme"
          className={CLASES_ACCION}
          disabled={!monto}
          onClick={() => monto && alPagar({ metodo: 'tarjeta', monto, referencia })}
        >
          Pagado con tarjeta
        </Boton>
      }
    >
      <div className="flex items-center gap-4">
        <span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-bloque bg-pista">
          <CreditCard size={26} />
        </span>
        <div className="flex flex-col">
          <p className="text-seccion font-extrabold">
            Cobra <span className="cifras">{formatearDinero(monto ?? 0)}</span> en la terminal
          </p>
          <p className="text-secundario">Confirma cuando la terminal diga aprobado.</p>
        </div>
      </div>
      <div className="grid gap-4 pt-1 sm:grid-cols-2">
        <CampoDinero etiqueta="Monto" valor={monto} alCambiar={setMonto} className={CAMPO_GRANDE} />
        <Campo
          etiqueta="Referencia (opcional)"
          placeholder="Últimos 4 dígitos o autorización"
          value={referencia}
          maxLength={30}
          className={CAMPO_GRANDE}
          onChange={(e) => setReferencia(e.target.value)}
        />
      </div>
    </CuerpoMetodo>
  );
}
