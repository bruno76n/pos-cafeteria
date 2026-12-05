import { expect, test, type Page } from '@playwright/test';
import { entrarCon, irAVentaConCajaAbierta, leerServidor, PIN, prepararDispositivo } from '../ayudas';
import { capturar } from './capturar';
import { AHORA, armarSemana, HOY, subir, ZONA } from './semana';

// Capturas de Resumen y Reportes (agente 7). El reloj del navegador se fija al viernes 4 de
// diciembre de 2026 a las 14:40 y las ventas de la semana se suben directo a la API (como si
// vinieran de esta caja), para tener barras por hora y por día que se puedan leer.

const AREA = 'resumen';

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
