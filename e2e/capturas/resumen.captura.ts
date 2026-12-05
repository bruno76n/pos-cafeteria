import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { resumirTurno } from '../../src/dominio/caja';
import type { Venta } from '../../src/dominio/tipos';
import { entrarCon, irAVentaConCajaAbierta, leerServidor, PIN, prepararDispositivo } from '../ayudas';
import { capturar } from './capturar';

// Capturas de Resumen y Reportes (agente 7). El reloj del navegador se fija al viernes 4 de
// diciembre de 2026 a las 14:40 y las ventas de la semana se suben directo a la API (como si
// vinieran de esta caja), para tener barras por hora y por día que se puedan leer.

const AREA = 'resumen';
const ZONA = '-06:00';
const HOY = '2026-12-04';
const AHORA = new Date(`${HOY}T14:40:00${ZONA}`);

type Ref = { id: string; nombre: string };
const ENCARGADA: Ref = { id: 'encargada', nombre: 'Encargada' };
const CAJERO: Ref = { id: 'cajero', nombre: 'Cajero' };

const PRODUCTOS = [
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
function azar(semilla: number) {
  let s = semilla;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

const fechaISO = (dia: string, hora: number, minuto: number) =>
  new Date(
    `${dia}T${String(hora).padStart(2, '0')}:${String(minuto).padStart(2, '0')}:00${ZONA}`,
  ).toISOString();

interface Operacion {
  tabla: string;
  registro: Record<string, unknown> & { id: string };
}

async function subir(request: APIRequestContext, ops: Operacion[]) {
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
function armarSemana(dispositivo: { id: string; nombre: string; prefijo: string }) {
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

const irA = (page: Page, seccion: string) =>
  page
    .getByRole('navigation', { name: 'Secciones', exact: true })
    .getByRole('link', { name: seccion, exact: true })
    .click();

test('Resumen y Reportes en un día sin ventas', async ({ page }) => {
  await page.clock.setFixedTime(new Date(`${HOY}T08:05:00${ZONA}`));
  await prepararDispositivo(page, 'Z', 'Caja 2');
  await entrarCon(page, PIN.dueno);
  await expect(page.getByRole('heading', { name: 'Viernes 4 de diciembre' })).toBeVisible();
  await capturar(page, AREA, '01-resumen-sin-ventas');

  await irAVentaConCajaAbierta(page);
  await irA(page, 'Resumen');
  await expect(page.getByText('Todavía no hay ventas hoy.').first()).toBeVisible();
  await capturar(page, AREA, '02-resumen-caja-abierta-sin-ventas');

  await irA(page, 'Reportes');
  await expect(page.getByText('No hay ventas en estas fechas.')).toBeVisible();
  await capturar(page, AREA, '03-reportes-sin-datos');
});

test('Resumen y Reportes con una semana de ventas', async ({ page, request }) => {
  test.setTimeout(240_000);
  await page.clock.setFixedTime(AHORA);
  await prepararDispositivo(page, 'A', 'Caja 1');
  const buscar = async () =>
    (await leerServidor(request))('dispositivos').find((d) => d.nombre === 'Caja 1') as
      { id: string; nombre: string } | undefined;
  await expect.poll(buscar, { timeout: 20_000 }).toBeTruthy();
  const dispositivo = (await buscar())!;
  await subir(request, armarSemana({ ...dispositivo, prefijo: 'A' }));
  await entrarCon(page, PIN.dueno);

  // Resumen del dueño: espera a que lleguen las ventas subidas.
  await expect(page.getByText(/en 43 ventas/)).toBeVisible({ timeout: 30_000 });
  await capturar(page, AREA, '04-resumen-con-ventas');

  await irA(page, 'Reportes');
  await expect(page.getByRole('list', { name: 'Ventas por hora' })).toBeVisible();
  await capturar(page, AREA, '05-reportes-hoy-productos');

  const tabla = (nombre: string) => page.getByRole('button', { name: nombre, exact: true }).click();
  await tabla('Grupos');
  await capturar(page, AREA, '06-reportes-hoy-grupos');
  await tabla('Cajeros');
  await capturar(page, AREA, '07-reportes-hoy-cajeros');

  await page.getByRole('button', { name: 'Esta semana' }).click();
  await tabla('Cortes');
  await expect(page.getByRole('list', { name: 'Ventas por día' })).toBeVisible();
  await capturar(page, AREA, '08-reportes-semana-cortes');
  await tabla('Productos');
  await page.getByRole('button', { name: 'Por cantidad' }).click();
  await capturar(page, AREA, '09-reportes-semana-productos-por-cantidad');

  await page.getByRole('button', { name: 'Este mes' }).click();
  await capturar(page, AREA, '10-reportes-mes');

  // Rango personalizado: una semana con datos, 30 días (barras sin montos) y uno sin ventas.
  const fechas = async (desde: string, hasta: string) => {
    await page.getByLabel('Desde').fill(desde);
    await page.getByLabel('Hasta').fill(hasta);
    await page.getByLabel('Hasta').blur();
  };
  await page.getByRole('button', { name: 'Rango personalizado' }).click();
  await fechas('2026-11-25', '2026-12-02');
  await expect(page.getByRole('list', { name: 'Ventas por día' })).toBeVisible();
  await capturar(page, AREA, '11-reportes-rango');
  await fechas('2026-11-05', '2026-12-04');
  await tabla('Grupos');
  await capturar(page, AREA, '12-reportes-rango-30-dias');
  await fechas('2026-11-10', '2026-11-20');
  await expect(page.getByText('No hay ventas en estas fechas.')).toBeVisible();
  await capturar(page, AREA, '13-reportes-rango-sin-ventas');

  // Sin conexión: fuera de los 35 días locales no hay reporte; dentro, se avisa que puede faltar algo.
  await page.context().setOffline(true);
  await fechas('2026-10-01', '2026-10-15');
  await expect(page.getByRole('alert').filter({ hasText: 'Sin conexión' })).toBeVisible();
  await capturar(page, AREA, '14-reportes-sin-conexion-fuera-de-rango');
  await page.getByRole('button', { name: 'Esta semana' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'puede faltar' })).toBeVisible({ timeout: 40_000 });
  await capturar(page, AREA, '15-reportes-sin-conexion-semana');
  await page.context().setOffline(false);

  // Tablet chica y vertical: el rango baja de la barra al contenido.
  await page.setViewportSize({ width: 1024, height: 768 });
  await capturar(page, AREA, '16-reportes-1024');
  await page.setViewportSize({ width: 800, height: 1280 });
  await capturar(page, AREA, '17-reportes-vertical');
  await page.setViewportSize({ width: 1024, height: 768 });
  await irA(page, 'Resumen');
  await capturar(page, AREA, '18-resumen-1024');
  // Celular del dueño (riel abajo; Reportes está en "Más").
  await page.setViewportSize({ width: 390, height: 844 });
  await capturar(page, AREA, '21-resumen-celular');
  await page.goBack();
  await expect(page.getByRole('list', { name: 'Ventas por hora' })).toBeVisible();
  await capturar(page, AREA, '22-reportes-celular');
  await page.setViewportSize({ width: 1280, height: 800 });

  // Cajero: sin permiso de reportes ve la caja y las cuentas, sin cifras del día.
  await irA(page, 'Reportes');
  await page.reload();
  await entrarCon(page, PIN.cajero);
  await expect(page.getByText(/no puede ver reportes/i)).toBeVisible();
  await capturar(page, AREA, '19-reportes-cajero-sin-permiso');
  await irA(page, 'Resumen');
  await expect(page.getByText('Hola, Cajero.')).toBeVisible();
  await capturar(page, AREA, '20-resumen-cajero-sin-reportes');
});
