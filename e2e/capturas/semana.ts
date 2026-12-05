import { expect, type APIRequestContext } from '@playwright/test';
import { resumirTurno } from '../../src/dominio/caja';
import type { Venta } from '../../src/dominio/tipos';

// Una semana de ventas de una caja (lunes 30 de noviembre al viernes 4 de diciembre de 2026, con la
// caja de hoy abierta, dos cuentas abiertas, una cancelación, una devolución y un gasto). Se sube
// directo a la API como si viniera de esa caja; el reloj del navegador se fija en AHORA.

export const ZONA = '-06:00';
export const HOY = '2026-12-04';
export const AHORA = new Date(`${HOY}T14:40:00${ZONA}`);

export type Ref = { id: string; nombre: string };
export const ENCARGADA: Ref = { id: 'encargada', nombre: 'Encargada' };
export const CAJERO: Ref = { id: 'cajero', nombre: 'Cajero' };

export const PRODUCTOS = [
  { id: 'crepa-dulce', nombre: 'Crepa dulce', cat: 'crepas', catNombre: 'Crepas', precio: 7500, peso: 9 },
  { id: 'crepa-salada', nombre: 'Crepa salada', cat: 'crepas', catNombre: 'Crepas', precio: 8000, peso: 6 },
  { id: 'americano', nombre: 'Americano', cat: 'cafes', catNombre: 'Cafés', precio: 4500, peso: 8 },
  { id: 'latte', nombre: 'Latte', cat: 'cafes', catNombre: 'Cafés', precio: 6500, peso: 6 },
  { id: 'capuchino', nombre: 'Capuchino', cat: 'cafes', catNombre: 'Cafés', precio: 6200, peso: 4 },
  { id: 'chai-latte', nombre: 'Chai latte', cat: 'cafes', catNombre: 'Cafés', precio: 6800, peso: 2 },
  {
    id: 'frappe-cafe',
    nombre: 'Frappé de café',
    cat: 'bebidas-frias',
    catNombre: 'Bebidas frías',
    precio: 7800,
    peso: 4,
  },
  {
    id: 'limonada',
    nombre: 'Limonada natural',
    cat: 'bebidas-frias',
    catNombre: 'Bebidas frías',
    precio: 4500,
    peso: 3,
  },
  {
    id: 'croissant-jyq',
    nombre: 'Croissant de jamón y queso',
    cat: 'alimentos',
    catNombre: 'Alimentos',
    precio: 8500,
    peso: 3,
  },
  { id: 'brownie', nombre: 'Brownie', cat: 'postres', catNombre: 'Postres', precio: 4500, peso: 3 },
  { id: 'pay-queso', nombre: 'Pay de queso', cat: 'postres', catNombre: 'Postres', precio: 6000, peso: 2 },
];

/** Números pseudoaleatorios repetibles (las capturas salen iguales cada vez). */
export function azar(semilla: number) {
  let s = semilla;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

export const fechaISO = (dia: string, hora: number, minuto: number) =>
  new Date(
    `${dia}T${String(hora).padStart(2, '0')}:${String(minuto).padStart(2, '0')}:00${ZONA}`,
  ).toISOString();

export interface Operacion {
  tabla: string;
  registro: Record<string, unknown> & { id: string };
}

export async function subir(request: APIRequestContext, ops: Operacion[]) {
  const acceso = await request.post('/api/acceso', {
    data: { correo: 'caja@demo.test', contrasena: 'demo1234' },
  });
  const { token } = (await acceso.json()) as { token: string };
  for (let i = 0; i < ops.length; i += 100) {
    const res = await request.post('/api/sync/push', {
      headers: { Authorization: `Bearer ${token}` },
      data: {
        operaciones: ops.slice(i, i + 100).map((o) => ({
          id: crypto.randomUUID(),
          tabla: o.tabla,
          tipo: 'crear',
          registroId: o.registro.id,
          datos: o.registro,
          creadaEn: new Date().toISOString(),
        })),
      },
    });
    const { resultados } = (await res.json()) as { resultados: { resultado: string; motivo?: string }[] };
    const rechazada = resultados.find((r) => r.resultado === 'rechazada');
    expect(rechazada?.motivo).toBeUndefined();
  }
}

/** Ventas de la semana (lunes 30 de noviembre a hoy) para la caja indicada. */
export function armarSemana(dispositivo: { id: string; nombre: string; prefijo: string }) {
  const ops: Operacion[] = [];
  const r = azar(7);
  let folio = 100;
  const elegir = () => {
    const total = PRODUCTOS.reduce((s, p) => s + p.peso, 0);
    let x = r() * total;
    return PRODUCTOS.find((p) => (x -= p.peso) < 0) ?? PRODUCTOS[0]!;
  };
  const crearVenta = (dia: string, hora: number, minuto: number, turnoId: string, cajero: Ref) => {
    const lineas = Array.from({ length: 1 + Math.floor(r() * 3) }, () => {
      const p = elegir();
      const cantidad = r() < 0.8 ? 1 : 2;
      return {
        id: crypto.randomUUID(),
        productoId: p.id,
        nombre: p.nombre,
        categoriaId: p.cat,
        categoriaNombre: p.catNombre,
        precioBase: p.precio,
        modificadores: [],
        precioUnitario: p.precio,
        cantidad,
        nota: null,
        importe: p.precio * cantidad,
        vaACocina: true,
      };
    });
    const total = lineas.reduce((s, l) => s + l.importe, 0);
    const x = r();
    const metodo = x < 0.55 ? 'efectivo' : x < 0.9 ? 'tarjeta' : 'transferencia';
    const recibido = metodo === 'efectivo' ? Math.ceil(total / 5000) * 5000 : undefined;
    const base = Math.round(total / 1.16);
    folio += 1;
    const fecha = fechaISO(dia, hora, minuto);
    return {
      id: crypto.randomUUID(),
      folio: `${dispositivo.prefijo}-${String(folio).padStart(6, '0')}`,
      folioNumero: folio,
      dispositivoId: dispositivo.id,
      dispositivoNombre: dispositivo.nombre,
      turnoId,
      fecha,
      dia,
      cajero,
      cliente: null,
      lineas,
      subtotal: total,
      descuento: null,
      iva: { tasa: 0.16, incluido: true, base, monto: total - base },
      total,
      pagos: [{ metodo, monto: total, ...(recibido ? { recibido } : {}) }],
      cambio: recibido ? recibido - total : 0,
      estado: 'pagada',
      devuelto: 0,
      cancelacion: null,
      actualizadoEn: fecha,
    };
  };

  // Lunes a jueves: un turno cerrado por día con su corte.
  const dias: [string, number[]][] = [
    ['2026-11-30', [2, 5, 7, 6, 3, 4, 6, 3, 1]],
    ['2026-12-01', [3, 6, 8, 6, 4, 5, 7, 3, 2]],
    ['2026-12-02', [2, 4, 6, 5, 3, 4, 5, 2, 1]],
    ['2026-12-03', [3, 7, 9, 7, 5, 6, 8, 4, 2]],
  ];
  const diferencias = [0, -1500, 2000, 0];
  dias.forEach(([dia, porHora], d) => {
    const turnoId = crypto.randomUUID();
    const ventas = porHora.flatMap((n, h) =>
      Array.from({ length: n }, (_, k) =>
        crearVenta(dia, 7 + h, Math.floor((k * 60) / n) + 3, turnoId, k % 3 ? ENCARGADA : CAJERO),
      ),
    );
    const turno = {
      id: turnoId,
      dispositivoId: dispositivo.id,
      dispositivoNombre: dispositivo.nombre,
      estado: 'abierto' as const,
      abiertoPor: ENCARGADA,
      abiertoEn: fechaISO(dia, 7, 0),
      dia,
      fondoInicial: 50000,
      actualizadoEn: fechaISO(dia, 7, 0),
    };
    const esperado = resumirTurno({
      turno,
      ventas: ventas as unknown as Venta[],
      movimientos: [],
      devoluciones: [],
    }).efectivoEsperado;
    const contado = esperado + diferencias[d]!;
    const resumen = resumirTurno({
      turno,
      ventas: ventas as unknown as Venta[],
      movimientos: [],
      devoluciones: [],
      contado,
    });
    ops.push({
      tabla: 'turnos',
      registro: {
        ...turno,
        estado: 'cerrado',
        cerradoPor: ENCARGADA,
        cerradoEn: fechaISO(dia, 16, 10),
        efectivoContado: contado,
        resumen,
        actualizadoEn: fechaISO(dia, 16, 10),
      },
    });
    ops.push(...ventas.map((v) => ({ tabla: 'ventas', registro: v })));
  });

  // Hoy: caja abierta desde las 7:02 con ventas hasta las 14:35, una cancelación, una devolución y un gasto.
  const turnoHoy = crypto.randomUUID();
  ops.push({
    tabla: 'turnos',
    registro: {
      id: turnoHoy,
      dispositivoId: dispositivo.id,
      dispositivoNombre: dispositivo.nombre,
      estado: 'abierto',
      abiertoPor: ENCARGADA,
      abiertoEn: fechaISO(HOY, 7, 2),
      dia: HOY,
      fondoInicial: 50000,
      actualizadoEn: fechaISO(HOY, 7, 2),
    },
  });
  const porHoraHoy = [2, 6, 9, 7, 4, 5, 8, 3];
  const ventasHoy = porHoraHoy.flatMap((n, h) =>
    Array.from({ length: n }, (_, k) =>
      crearVenta(
        HOY,
        7 + h,
        Math.min(Math.floor((k * 60) / n) + 5, h === 7 ? 35 : 59),
        turnoHoy,
        k % 4 ? ENCARGADA : CAJERO,
      ),
    ),
  );
  const cancelada = ventasHoy[12]!;
  Object.assign(cancelada, {
    estado: 'cancelada',
    cancelacion: {
      motivo: 'Se equivocó de producto',
      usuario: ENCARGADA,
      autorizadoPor: null,
      fecha: cancelada.fecha,
    },
  });
  const devuelta = ventasHoy[20]!;
  const lineaDevuelta = devuelta.lineas[0]!;
  Object.assign(devuelta, { estado: 'devuelta_parcial', devuelto: lineaDevuelta.precioUnitario });
  ops.push(...ventasHoy.map((v) => ({ tabla: 'ventas', registro: v })));
  ops.push({
    tabla: 'devoluciones',
    registro: {
      id: crypto.randomUUID(),
      ventaId: devuelta.id,
      folioVenta: devuelta.folio,
      turnoId: turnoHoy,
      dispositivoId: dispositivo.id,
      lineas: [{ lineaId: lineaDevuelta.id, cantidad: 1, importe: lineaDevuelta.precioUnitario }],
      monto: lineaDevuelta.precioUnitario,
      metodo: 'efectivo',
      motivo: 'Llegó frío',
      usuario: ENCARGADA,
      autorizadoPor: null,
      fecha: fechaISO(HOY, 11, 20),
      dia: HOY,
      actualizadoEn: fechaISO(HOY, 11, 20),
    },
  });
  ops.push({
    tabla: 'movimientos',
    registro: {
      id: crypto.randomUUID(),
      turnoId: turnoHoy,
      dispositivoId: dispositivo.id,
      tipo: 'gasto',
      categoria: 'Insumos',
      concepto: 'Hielo',
      monto: 8000,
      usuario: ENCARGADA,
      fecha: fechaISO(HOY, 9, 15),
      dia: HOY,
      anulado: false,
      actualizadoEn: fechaISO(HOY, 9, 15),
    },
  });

  // Dos cuentas abiertas con lo que ya se mandó a cocina.
  [
    { numero: 1, nombre: 'Luis', hora: [14, 12], productos: [0, 3] },
    { numero: 2, nombre: 'Terraza', hora: [14, 28], productos: [1, 2, 9] },
  ].forEach((c) => {
    const cuentaId = crypto.randomUUID();
    const fecha = fechaISO(HOY, c.hora[0]!, c.hora[1]!);
    ops.push({
      tabla: 'cuentasVenta',
      registro: {
        id: cuentaId,
        dispositivoId: dispositivo.id,
        dispositivoNombre: dispositivo.nombre,
        turnoId: turnoHoy,
        dia: HOY,
        numero: c.numero,
        nombre: c.nombre,
        estado: 'abierta',
        ventaId: null,
        cancelacion: null,
        abiertaPor: ENCARGADA,
        fecha,
        actualizadoEn: fecha,
      },
    });
    ops.push({
      tabla: 'pedidos',
      registro: {
        id: crypto.randomUUID(),
        cuentaId,
        numero: 1,
        tipo: 'normal',
        lineas: c.productos.map((i) => {
          const p = PRODUCTOS[i]!;
          return {
            id: crypto.randomUUID(),
            productoId: p.id,
            nombre: p.nombre,
            categoriaId: p.cat,
            categoriaNombre: p.catNombre,
            precioBase: p.precio,
            modificadores: [],
            precioUnitario: p.precio,
            cantidad: 1,
            nota: null,
            importe: p.precio,
            vaACocina: true,
            comanda: 1,
          };
        }),
        enviadoPor: ENCARGADA,
        autorizadoPor: null,
        fecha,
        dia: HOY,
        actualizadoEn: fecha,
      },
    });
  });
  return ops;
}
