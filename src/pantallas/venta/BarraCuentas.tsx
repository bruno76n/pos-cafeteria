import { PestanaCuenta, PestanaNuevaCuenta } from '@/componentes/PestanaCuenta';
import { useConfig, useCuentasAbiertasConLineas } from '@/datos/consultas';
import { calcularTotales, lineasParaVenta } from '@/dominio/carrito';
import { useCarrito } from '@/estado/carrito';
import { useAhora } from '@/componentes/useAhora';
import { minutosDesde } from '@/dominio/tiempo';

/**
 * Cuentas abiertas (de todas las cajas) como pestañas de la barra superior: "7 · Luis", minutos
 * abierta y total (con lo que falta por enviar); punto ámbar si tiene algo por enviar y la activa en
 * negro. "+ Nueva cuenta" regresa al borrador sin cuenta, que se vuelve cuenta al enviarlo a cocina
 * o al cobrarlo. `alCambiar` avisa antes de cambiar (p. ej. para cerrar el cobro).
 */
export function BarraCuentas({ alCambiar }: { alCambiar?: () => void }) {
  const config = useConfig();
  const cuentas = useCuentasAbiertasConLineas();
  const cuentaActivaId = useCarrito((s) => s.cuentaActivaId);
  const borradores = useCarrito((s) => s.borradores);
  const ahora = useAhora();
  if (!config || !cuentas) return null;
  const activar = (id: string | null) => {
    alCambiar?.();
    useCarrito.getState().activarCuenta(id);
  };
  const variasCajas = new Set(cuentas.map((c) => c.cuenta.dispositivoId)).size > 1;

  return (
    <nav
      aria-label="Cuentas abiertas"
      className="-mx-1 flex min-w-0 flex-1 items-center gap-2 overflow-x-auto px-1 py-2 [scrollbar-width:none]"
    >
      {cuentas.map(({ cuenta, lineas }) => {
        const borrador = borradores[cuenta.id];
        const porEnviar = borrador ? lineasParaVenta(borrador) : [];
        const total = calcularTotales(
          [...lineas, ...porEnviar],
          borrador?.descuento ?? null,
          config.ventas,
        ).total;
        return (
          <PestanaCuenta
            key={cuenta.id}
            numero={cuenta.numero}
            nombre={cuenta.nombre}
            minutos={minutosDesde(cuenta.fecha, ahora)}
            total={total}
            porEnviar={porEnviar.length > 0}
            caja={variasCajas ? cuenta.dispositivoNombre : null}
            activa={cuenta.id === cuentaActivaId}
            alTocar={() => activar(cuenta.id)}
          />
        );
      })}
      <PestanaNuevaCuenta activa={cuentaActivaId === null} alTocar={() => activar(null)} />
    </nav>
  );
}
