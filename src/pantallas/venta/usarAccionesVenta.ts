import { useEffect, useState } from 'react';
import { useCuenta, usePedidosDeCuenta } from '@/datos/consultas';
import {
  anularLinea,
  cancelarCuenta,
  cobrarCuenta,
  cobrarVentaRapida,
  enviarPedido,
} from '@/datos/escrituras';
import { calcularTotales, lineasParaVenta } from '@/dominio/carrito';
import { consolidarLineas } from '@/dominio/cuentas';
import type {
  ConfigGeneral,
  Cuenta,
  Dispositivo,
  LineaVenta,
  Pago,
  Pedido,
  Turno,
  Usuario,
} from '@/dominio/tipos';
import { useAutorizar } from '@/estado/autorizacion';
import { useCarrito } from '@/estado/carrito';
import { refUsuario } from '@/estado/sesion';
import {
  datosDeCuenta,
  datosDePedido,
  trabajosAlCobrar,
  trabajosDePedido,
  type TrabajoImpresion,
} from '@/impresion/comanda';
import type { useImpresora } from '@/impresion/usarImpresora';

interface Contexto {
  config: ConfigGeneral | null | undefined;
  turno: Turno | null | undefined;
  dispositivo: Dispositivo | null | undefined;
  usuario: Usuario | null | undefined;
  impresora: ReturnType<typeof useImpresora>;
}

/**
 * Lo que hace Nueva venta fuera de dibujar: la cuenta activa con sus pedidos y totales, enviar a
 * cocina, anular, cancelar la cuenta, cobrar y mandar las comandas a la impresora (con lo que
 * falló para "Reintentar comanda"). Las acciones no hacen nada mientras el contexto carga.
 */
export function useAccionesVenta({ config, turno, dispositivo, usuario, impresora }: Contexto) {
  const carrito = useCarrito((s) => s.carrito);
  const cuentaActivaId = useCarrito((s) => s.cuentaActivaId);
  const cuenta = useCuenta(cuentaActivaId);
  const pedidos = usePedidosDeCuenta(cuentaActivaId);
  const autorizar = useAutorizar();
  /** Total que se está cobrando (null = el cobro está cerrado). Se fija al abrirlo. */
  const [cobrando, setCobrando] = useState<number | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [errorEnvio, setErrorEnvio] = useState<string | null>(null);
  const [comandaPendiente, setComandaPendiente] = useState<TrabajoImpresion[] | null>(null);
  /** Lo que "Cobro listo" imprime al aparecer (solo justo después de cobrar; no tras recargar). */
  const [imprimirAlEntrar, setImprimirAlEntrar] = useState<TrabajoImpresion[] | null>(null);

  // Si la cuenta activa ya no está abierta (se cobró o canceló en otro dispositivo), se suelta su borrador.
  useEffect(() => {
    if (cuentaActivaId && cuenta !== undefined && cuenta?.estado !== 'abierta') {
      useCarrito.getState().soltarCuenta(cuentaActivaId);
    }
  }, [cuentaActivaId, cuenta]);

  const enviadas = consolidarLineas(pedidos ?? []);
  const totales = config
    ? calcularTotales([...enviadas, ...lineasParaVenta(carrito)], carrito.descuento, config.ventas)
    : null;
  const listo = config && turno && dispositivo && usuario ? { config, turno, dispositivo, usuario } : null;

  /** Manda la comanda de un pedido (o su aviso de anulación) a la impresora y guarda el intento para reintentarlo. */
  function imprimirComanda(c: Cuenta, pedido: Pedido, opciones: { alEnviar: boolean }) {
    if (!listo) return;
    // Una reimpresión lleva su marca y "Comanda 2 de 3" solo si la comanda ya salió sola al enviarse.
    const reimpresion = !opciones.alEnviar && impresora.imprimirAlCobrar;
    const trabajos = trabajosDePedido(
      datosDePedido(c, pedido, {
        ...(opciones.alEnviar ? { dispositivoNombre: listo.dispositivo.nombre } : {}),
        ...(reimpresion ? { totalPedidos: pedidos?.length } : {}),
      }),
      listo.config,
      impresora.columnas,
      { reimpresion, anulacion: pedido.tipo === 'anulacion' },
    );
    if (trabajos.length === 0) return;
    setComandaPendiente(trabajos);
    void impresora.imprimirTrabajos(trabajos);
  }

  /** "Enviar a cocina": el borrador pasa a ser un pedido de la cuenta (que se abre si hace falta) y sale su comanda. */
  async function enviarACocina(): Promise<boolean> {
    if (!listo || (cuentaActivaId && !cuenta)) return false;
    const cajero = refUsuario(listo.usuario);
    setEnviando(true);
    setErrorEnvio(null);
    try {
      const { cuenta: enCurso, pedido } = await enviarPedido({
        destino: cuenta
          ? { cuentaId: cuenta.id }
          : { abrir: { nombre: null, turno: listo.turno, dispositivo: listo.dispositivo, usuario: cajero } },
        lineas: lineasParaVenta(carrito),
        usuario: cajero,
        nombre: carrito.cliente,
      });
      useCarrito.getState().pedidoEnviado(enCurso.id);
      if (impresora.imprimirAlCobrar) imprimirComanda(enCurso, pedido, { alEnviar: true });
      return true;
    } catch (e) {
      setErrorEnvio((e as Error).message);
      return false;
    } finally {
      setEnviando(false);
    }
  }

  /** Cobrar: con una cuenta, lo que falte por enviar sale a cocina primero; sin cuenta es venta de mostrador. */
  async function empezarCobro() {
    if (!totales || (cuentaActivaId && !cuenta)) return;
    const total = totales.total;
    if (cuenta && carrito.lineas.length > 0 && !(await enviarACocina())) return;
    setCobrando(total);
  }

  /** Anula piezas de una línea ya enviada (con permiso o PIN) y avisa a cocina si la tablet imprime sola. */
  async function anular(linea: LineaVenta, cantidad: number) {
    if (!cuenta) return;
    const permitido = await autorizar('cancelarVentas');
    if (!permitido) return;
    setErrorEnvio(null);
    try {
      const { cuenta: enCurso, pedido } = await anularLinea({
        cuentaId: cuenta.id,
        lineaId: linea.id,
        cantidad,
        usuario: permitido.usuario,
        autorizadoPor: permitido.autorizadoPor,
      });
      if (impresora.imprimirAlCobrar) imprimirComanda(enCurso, pedido, { alEnviar: true });
    } catch (e) {
      setErrorEnvio((e as Error).message);
    }
  }

  /** Cancela la cuenta (con permiso o PIN si ya tenía pedidos) y, si se pide, avisa a cocina. */
  async function cancelarLaCuenta(motivo: string, avisar: boolean) {
    if (!cuenta || !listo) return;
    const permitido =
      enviadas.length > 0 || (pedidos?.length ?? 0) > 0
        ? await autorizar('cancelarVentas')
        : { usuario: refUsuario(listo.usuario), autorizadoPor: null };
    if (!permitido) return;
    setErrorEnvio(null);
    try {
      const cancelada = await cancelarCuenta({
        cuentaId: cuenta.id,
        motivo,
        usuario: permitido.usuario,
        autorizadoPor: permitido.autorizadoPor,
      });
      if (avisar) {
        const trabajos = trabajosDePedido(
          datosDeCuenta(cancelada, enviadas),
          listo.config,
          impresora.columnas,
          {
            cancelada: true,
          },
        );
        setComandaPendiente(trabajos);
        void impresora.imprimirTrabajos(trabajos);
      }
    } catch (e) {
      setErrorEnvio((e as Error).message);
    }
  }

  /** Confirma el pago: cobra la cuenta (o la venta rápida) y deja listo lo que Cobro listo imprime al aparecer. */
  async function confirmarVenta(pagos: Pago[]) {
    if (!listo) return;
    const datos = {
      descuento: carrito.descuento,
      cliente: carrito.cliente,
      config: listo.config.ventas,
      pagos,
      turno: listo.turno,
      dispositivo: listo.dispositivo,
      cajero: refUsuario(listo.usuario),
    };
    const cobro = cuenta
      ? await cobrarCuenta({ ...datos, cuentaId: cuenta.id })
      : await cobrarVentaRapida({ ...datos, lineas: lineasParaVenta(carrito) });
    setImprimirAlEntrar(
      impresora.imprimirAlCobrar
        ? trabajosAlCobrar(cobro, listo.config, impresora.columnas, { deCuenta: Boolean(cuenta) })
        : null,
    );
    const { venta } = cobro;
    useCarrito
      .getState()
      .terminarVenta({ ventaId: venta.id, folio: venta.folio, cambio: venta.cambio, total: venta.total });
    setCobrando(null);
    setComandaPendiente(null);
  }

  /** "Nueva venta" en Cobro listo. */
  function terminarCobroListo() {
    setImprimirAlEntrar(null);
    useCarrito.getState().descartarResultado();
  }

  const fallaComanda = Boolean(comandaPendiente && impresora.fallo?.fallidos.includes('comanda'));

  return {
    carrito,
    cuenta,
    pedidos,
    enviadas,
    totales,
    cobrando,
    cerrarCobro: () => setCobrando(null),
    enviando,
    errorEnvio,
    /** Trabajos de la última comanda que falló (para "Reintentar comanda"), o null. */
    comandaFallida: fallaComanda ? comandaPendiente : null,
    imprimirAlEntrar,
    imprimirComanda,
    enviarACocina,
    empezarCobro,
    anular,
    cancelarLaCuenta,
    confirmarVenta,
    terminarCobroListo,
  };
}
