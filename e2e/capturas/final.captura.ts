import { expect, test, type Page } from '@playwright/test';
import {
  cobroListo,
  conectarBluetooth,
  escribirPin,
  leerServidor,
  panelVenta,
  PIN,
  prepararDispositivo,
  simularBluetooth,
} from '../ayudas';
import { capturar } from './capturar';
import { AHORA, armarSemana, subir } from './semana';

// Revisión final del rediseño (fase 21.3): las 14 pantallas de docs/diseno/pantallas-referencia.html
// con datos de una semana real, en docs/diseno/capturas/final/. Se corre solo:
// `npm run capturas -- e2e/capturas/final.captura.ts`.

const foto = (page: Page, nombre: string) => capturar(page, 'final', nombre);

const irA = (page: Page, seccion: string | RegExp) =>
  page
    .getByRole('navigation', { name: 'Secciones', exact: true })
    .getByRole('link', { name: seccion, exact: typeof seccion === 'string' })
    .click();

async function opcionesCrepa(page: Page) {
  await page.getByRole('tab', { name: 'Crepas' }).click();
  await page.getByRole('button', { name: /^Crepa dulce/ }).click();
  const opciones = page.getByRole('dialog', { name: 'Crepa dulce' });
  await opciones.getByRole('button', { name: /^Grande/ }).click();
  for (const i of ['Nutella', 'Fresa']) await opciones.getByRole('button', { name: i }).click();
  return opciones;
}

async function latteConAlmendra(page: Page) {
  await page.getByRole('tab', { name: 'Cafés' }).click();
  await page
    .getByRole('button', { name: /^Latte/ })
    .first()
    .click();
  const opciones = page.getByRole('dialog', { name: 'Latte' });
  await opciones.getByRole('button', { name: /^Mediano/ }).click();
  await opciones.getByRole('button', { name: /Almendra/ }).click();
  await opciones.getByRole('button', { name: /^Agregar/ }).click();
}

test('las 14 pantallas del rediseño', async ({ page, request }) => {
  test.setTimeout(240_000);
  await page.clock.setFixedTime(AHORA);
  await simularBluetooth(page);
  await prepararDispositivo(page, 'A', 'Caja 1');
  const buscar = async () =>
    (await leerServidor(request))('dispositivos').find((d) => d.nombre === 'Caja 1') as
      { id: string; nombre: string } | undefined;
  await expect.poll(buscar, { timeout: 20_000 }).toBeTruthy();
  await subir(request, armarSemana({ ...(await buscar())!, prefijo: 'A' }));

  // 1 · PIN, a medio escribir.
  await expect(page.getByRole('heading', { name: 'Escribe tu PIN' })).toBeVisible();
  await escribirPin(page, PIN.dueno.slice(0, 2));
  await foto(page, '01-pin');
  await escribirPin(page, PIN.dueno.slice(2));
  await expect(page.getByRole('heading', { name: 'Escribe tu PIN' })).toBeHidden();

  // 2 · Resumen del dueño con las ventas de hoy.
  await expect(page.getByText(/en 43 ventas/)).toBeVisible({ timeout: 30_000 });
  await foto(page, '02-resumen');

  // 14 · Impresora (Ajustes), conectada: así el cobro imprime solo.
  await conectarBluetooth(page);
  // El interruptor de impresión automática deja el contenido desplazado: de vuelta arriba.
  await page.evaluate(() => document.querySelectorAll('main *').forEach((e) => e.scrollTo({ top: 0 })));
  await foto(page, '14-impresora');

  // 4 · Opciones de crepa: Grande con dos ingredientes, antes de agregar.
  await irA(page, 'Orden');
  await expect(page.getByRole('tablist', { name: 'Categorías' })).toBeVisible();
  const opciones = await opcionesCrepa(page);
  await foto(page, '04-opciones-crepa');
  await opciones.getByRole('button', { name: /^Agregar/ }).click();

  // 3 · Orden: cuenta "Mesa 4" con una comanda enviada y dos productos por enviar.
  await latteConAlmendra(page);
  await panelVenta(page).getByPlaceholder('Nombre del cliente').fill('Mesa 4');
  await panelVenta(page)
    .getByRole('button', { name: /^Enviar a cocina/ })
    .click();
  await expect(panelVenta(page).getByRole('region', { name: /^Comanda 1 · / })).toBeVisible();
  await page.getByRole('tab', { name: 'Postres' }).click();
  await page.getByRole('button', { name: /^Brownie/ }).click();
  await page.getByRole('button', { name: /^Galleta de chispas/ }).click();
  await foto(page, '03-orden');
  await panelVenta(page)
    .getByRole('button', { name: /^Enviar a cocina/ })
    .click();
  await expect(panelVenta(page).getByRole('region', { name: /^Comanda 2 · / })).toBeVisible();

  // 5 · Cuentas abiertas: las dos de la mañana y la Mesa 4.
  await irA(page, /Cuentas$/);
  const cuentas = page.getByRole('list', { name: 'Cuentas abiertas' }).getByRole('listitem');
  await expect(cuentas).toHaveCount(3);
  await foto(page, '05-cuentas');

  // 6 · Cobro en efectivo con $500.
  await cuentas.filter({ hasText: 'Mesa 4' }).getByRole('button', { name: 'Cobrar', exact: true }).click();
  const cobro = page.getByRole('dialog', { name: 'Cobro', exact: true });
  await cobro.getByRole('button', { name: '5', exact: true }).click();
  await cobro.getByRole('button', { name: '00', exact: true }).click();
  await expect(cobro).toContainText('Cambio');
  await foto(page, '06-cobro');

  // 7 · Cambio y ticket, ya impreso.
  await cobro.getByRole('button', { name: 'Confirmar cobro' }).click();
  const listo = cobroListo(page);
  await expect(listo.getByRole('status')).toHaveText('Ticket enviado a la impresora', { timeout: 15_000 });
  const folio = (await listo.textContent())?.match(/A-\d{6}/)?.[0];
  expect(folio).toBeTruthy();
  await foto(page, '07-cambio-y-ticket');
  await listo.getByRole('button', { name: 'Nueva venta' }).click();
  await expect(listo).toBeHidden();

  // 8 · Ventas de hoy con la venta de la Mesa 4 elegida.
  await irA(page, 'Ventas');
  await page.getByRole('link', { name: folio!, exact: true }).click();
  await expect(page.getByRole('region', { name: `Venta ${folio}` })).toBeVisible();
  await foto(page, '08-ventas');

  // 9 · Caja: movimientos del turno de hoy.
  await irA(page, 'Caja');
  await page.getByRole('link', { name: 'Movimientos', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Movimientos', level: 1 })).toBeVisible();
  await expect(page.getByRole('table', { name: 'Movimientos del turno' })).toBeVisible();
  await foto(page, '09-caja');

  // 10 · Cierre de caja: contando el efectivo.
  await page.getByRole('link', { name: 'Caja actual', exact: true }).click();
  const piezas = (denominacion: string) => page.getByLabel(`Piezas de ${denominacion}`, { exact: true });
  await piezas('Billete de $500').fill('3');
  await piezas('Billete de $200').fill('4');
  await piezas('Billete de $100').fill('6');
  await piezas('Billete de $50').fill('5');
  await piezas('Billete de $20').fill('8');
  await expect(page.getByRole('status', { name: 'Diferencia' })).toContainText(/Faltan|Sobran|Cuadra/);
  await foto(page, '10-cierre-de-caja');

  // 11 · Menú: productos con el color de su grupo.
  await irA(page, 'Menú');
  await expect(page.getByRole('list', { name: 'Productos' })).toBeVisible();
  await foto(page, '11-menu');

  // 12 · Reportes de la semana.
  await irA(page, 'Reportes');
  await page.getByRole('button', { name: 'Esta semana' }).click();
  await expect(page.getByRole('list', { name: 'Ventas por día' })).toBeVisible();
  await foto(page, '12-reportes');

  // 13 · Usuarios y roles.
  await irA(page, 'Usuarios');
  await expect(page.getByRole('row').filter({ hasText: 'Cajero' }).first()).toBeVisible();
  await foto(page, '13-usuarios');
});
