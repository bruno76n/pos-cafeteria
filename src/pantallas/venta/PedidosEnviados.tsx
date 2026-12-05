import { Ban } from 'lucide-react';
import type { ComandaCuenta, LineaCuenta } from '@/componentes/CuentaPanel';
import { etiquetaComanda } from '@/dominio/cuentas';
import { formatearDinero } from '@/dominio/dinero';
import { formatearHora } from '@/dominio/fechas';
import { detalleLinea, nombreLinea } from '@/dominio/personalizacion';
import type { LineaVenta, Pedido } from '@/dominio/tipos';

/**
 * Una línea de venta (enviada o por enviar) como renglón de CuentaPanel: "Latte Mediano 16 oz",
 * con "2 × $85.00" (si hay varias piezas) y lo elegido en el detalle.
 */
export function aLineaCuenta(linea: LineaVenta, { negativa = false } = {}): LineaCuenta {
  const partes = [
    linea.cantidad > 1 && !negativa ? `${linea.cantidad} × ${formatearDinero(linea.precioUnitario)}` : null,
    detalleLinea(linea) || null,
  ].filter(Boolean);
  return {
    id: linea.id,
    cantidad: linea.cantidad,
    nombre: nombreLinea(linea),
    detalle: partes.length > 0 ? partes.join(' · ') : null,
    nota: linea.nota,
    importe: negativa ? -linea.importe : linea.importe,
  };
}

/**
 * Lo ya mandado a cocina, agrupado por comanda para CuentaPanel: "Comanda 1 · enviada 8:42" con
 * Reimprimir (o Imprimir) y Anular en cada línea vigente. Una anulación es su propia comanda, con
 * las piezas en negativo. Las comandas que se anularon completas no se muestran.
 */
export function comandasEnviadas({
  pedidos,
  lineas,
  zona,
  alAnular,
  alImprimir,
  imprimiendo,
  reimprimir,
}: {
  pedidos: Pedido[];
  /** Líneas vigentes de la cuenta, cada una con el número de su comanda. */
  lineas: LineaVenta[];
  zona: string;
  /** Sin esto, solo lectura (sin Anular ni Reimprimir). */
  alAnular?: (linea: LineaVenta) => void;
  alImprimir?: (pedido: Pedido) => void;
  imprimiendo?: boolean;
  /** Las comandas ya salieron solas al enviarse: el botón dice "Reimprimir". */
  reimprimir: boolean;
}): ComandaCuenta[] {
  const verbo = reimprimir ? 'Reimprimir' : 'Imprimir';
  return pedidos.flatMap((pedido): ComandaCuenta[] => {
    const hora = formatearHora(pedido.fecha, zona);
    const etiqueta = etiquetaComanda(pedido.numero);
    const accion = alImprimir
      ? {
          etiqueta: `${verbo} ${etiqueta.toLowerCase()}`,
          alTocar: () => alImprimir(pedido),
          deshabilitado: imprimiendo,
        }
      : undefined;
    if (pedido.tipo === 'anulacion') {
      return [
        {
          id: pedido.id,
          titulo: `${etiqueta} · anulación · ${hora}`,
          lineas: pedido.lineas.map((l) => aLineaCuenta(l, { negativa: true })),
          accion: accion && { ...accion, texto: `${verbo} aviso` },
        },
      ];
    }
    const suyas = lineas.filter((l) => l.comanda === pedido.numero);
    if (suyas.length === 0) return [];
    return [
      {
        id: pedido.id,
        titulo: `${etiqueta} · enviada ${hora}`,
        lineas: suyas.map((l) => aLineaCuenta(l)),
        accion: accion && { ...accion, texto: verbo },
        accionLinea: alAnular
          ? (l) => {
              const linea = suyas.find((s) => s.id === l.id);
              return (
                linea && (
                  <button
                    type="button"
                    aria-label={`Anular ${l.nombre}`}
                    onClick={() => alAnular(linea)}
                    className="-my-3.5 -ml-2 inline-flex min-h-11 items-center gap-1 px-2 text-[12.5px] font-bold text-error active:opacity-70"
                  >
                    <Ban aria-hidden size={13} strokeWidth={2.4} /> Anular
                  </button>
                )
              );
            }
          : undefined,
      },
    ];
  });
}
