import { Plus } from 'lucide-react';
import { useConfig, useCuentasAbiertasConLineas } from '@/datos/consultas';
import { calcularTotales } from '@/dominio/carrito';
import { formatearDinero } from '@/dominio/dinero';
import { useCarrito } from '@/estado/carrito';

const BOTON =
  'flex min-h-14 shrink-0 rounded-boton px-4 leading-tight transition-transform duration-100 active:scale-[0.98]';

/**
 * Cuentas abiertas (de todas las cajas) para cambiar de una a otra con un toque: "7 · Luis" y su
 * total; la activa en negro. "+ Nueva cuenta" regresa al borrador sin cuenta, que se vuelve cuenta
 * al enviarlo a cocina o al cobrarlo. Sin cuentas abiertas no se muestra.
 */
export function BarraCuentas() {
  const config = useConfig();
  const cuentas = useCuentasAbiertasConLineas();
  const cuentaActivaId = useCarrito((s) => s.cuentaActivaId);
  if (!config || !cuentas || cuentas.length === 0) return null;
  const { activarCuenta } = useCarrito.getState();
  const variasCajas = new Set(cuentas.map((c) => c.cuenta.dispositivoId)).size > 1;

  return (
    <nav
      aria-label="Cuentas abiertas"
      className="flex shrink-0 gap-2 overflow-x-auto border-b border-borde px-4 py-2"
    >
      {cuentas.map(({ cuenta, lineas }) => {
        const activa = cuenta.id === cuentaActivaId;
        const nombre = `${cuenta.numero}${cuenta.nombre ? ` · ${cuenta.nombre}` : ''}`;
        const total = formatearDinero(calcularTotales(lineas, null, config.ventas).total);
        return (
          <button
            key={cuenta.id}
            type="button"
            aria-current={activa ? 'true' : undefined}
            aria-label={`Cuenta ${nombre}, ${total}`}
            onClick={() => activarCuenta(cuenta.id)}
            className={`${BOTON} flex-col items-start justify-center text-left ${activa ? 'bg-tinta text-superficie' : 'border border-borde bg-superficie active:bg-fondo'}`}
          >
            <span className="max-w-48 truncate font-semibold">
              {nombre}
              {variasCajas && (
                <span
                  className={`text-etiqueta font-normal ${activa ? 'text-superficie/70' : 'text-secundario'}`}
                >
                  {' '}
                  · {cuenta.dispositivoNombre}
                </span>
              )}
            </span>
            <span className={`cifras text-etiqueta ${activa ? 'text-superficie/80' : 'text-secundario'}`}>
              {total}
            </span>
          </button>
        );
      })}
      <button
        type="button"
        aria-current={cuentaActivaId === null ? 'true' : undefined}
        onClick={() => activarCuenta(null)}
        className={`${BOTON} items-center gap-2 border-2 border-dashed font-semibold ${
          cuentaActivaId === null ? 'border-tinta bg-fondo' : 'border-borde bg-superficie active:bg-fondo'
        }`}
      >
        <Plus aria-hidden size={20} /> Nueva cuenta
      </button>
    </nav>
  );
}
