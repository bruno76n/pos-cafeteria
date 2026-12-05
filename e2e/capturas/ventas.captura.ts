import { expect, test, type Page } from '@playwright/test';
import {
  entrarCon,
  irAVentaConCajaAbierta,
  nuevaVenta,
  panelVenta,
  PIN,
  prepararDispositivo,
} from '../ayudas';
import { capturar } from './capturar';

// Capturas del rediseño B de Ventas: lista (vacía, con varios estados, búsqueda sin resultados),
// venta elegida con su detalle, cancelada, devolución parcial, Devoluciones y ticket público.

const irA = (page: Page, seccion: string) =>
  page
    .getByRole('navigation', { name: 'Secciones', exact: true })
    .getByRole('link', { name: seccion, exact: true })
    .click();

const detalle = (page: Page, folio: string) => page.getByRole('region', { name: `Venta ${folio}` });

/** Vende lo indicado ([categoría, producto]) con Exacto en efectivo o con tarjeta. */
async function vender(
  page: Page,
  productos: [string, string][],
  metodo: 'efectivo' | 'tarjeta' = 'efectivo',
) {
  await irAVentaConCajaAbierta(page);
  for (const [categoria, producto] of productos) {
    await page.getByRole('tab', { name: categoria }).click();
    await page.getByRole('button', { name: new RegExp(`^${producto}`) }).click();
  }
  await cobrar(page, metodo);
}

async function cobrar(page: Page, metodo: 'efectivo' | 'tarjeta' = 'efectivo') {
  await panelVenta(page)
    .getByRole('button', { name: /^Cobrar/ })
    .click();
  const cobro = page.getByRole('dialog', { name: 'Cobro', exact: true });
  if (metodo === 'tarjeta') {
    await cobro.getByRole('tab', { name: 'Tarjeta' }).click();
    await cobro.getByRole('button', { name: 'Pagado con tarjeta' }).click();
  } else {
    await cobro.getByRole('button', { name: 'Exacto' }).click();
    await cobro.getByRole('button', { name: 'Confirmar cobro' }).click();
  }
  await nuevaVenta(page);
}

async function abrirVenta(page: Page, folio: string) {
  await page.getByRole('link', { name: folio, exact: true }).click();
  await expect(detalle(page, folio)).toBeVisible();
}

test('ventas, detalle, devoluciones y ticket público', async ({ page, browser, context }) => {
  await prepararDispositivo(page, 'V', 'Caja 1');
  await entrarCon(page, PIN.dueno);

  // Sin ventas
  await irA(page, 'Ventas');
  await expect(
    page.getByRole('region', { name: 'Lista de ventas' }).getByText('Todavía no hay ventas hoy.'),
  ).toBeVisible();
  await capturar(page, 'ventas', '01-sin-ventas');
  await page.getByRole('link', { name: 'Devoluciones', exact: true }).click();
  await expect(page.getByText('No hay devoluciones en estas fechas.')).toBeVisible();
  await capturar(page, 'ventas', '02-devoluciones-vacio');

  // Ventas de varios tipos
  await vender(page, [
    ['Postres', 'Brownie'],
    ['Postres', 'Galleta de chispas'],
  ]); // V-000001
  await vender(
    page,
    [
      ['Alimentos', 'Croissant de jamón y queso'],
      ['Bebidas frías', 'Agua embotellada'],
    ],
    'tarjeta',
  ); // V-000002
  await vender(page, [['Postres', 'Pay de queso']]); // V-000003 (se cancela)
  await vender(page, [
    ['Alimentos', 'Molletes'],
    ['Postres', 'Rol de canela'],
    ['Postres', 'Pan de plátano'],
  ]); // V-000004

  // Una cuenta con dos comandas (V-000005)
  await irAVentaConCajaAbierta(page);
  await page.getByRole('tab', { name: 'Postres' }).click();
  await page.getByRole('button', { name: /^Brownie/ }).click();
  await panelVenta(page).getByPlaceholder('Nombre del cliente').fill('Luis');
  await panelVenta(page).getByRole('button', { name: 'Enviar a cocina' }).click();
  await page.getByRole('tab', { name: 'Alimentos' }).click();
  await page.getByRole('button', { name: /^Bagel con queso crema/ }).click();
  await panelVenta(page).getByRole('button', { name: 'Enviar a cocina' }).click();
  await cobrar(page);

  // Cancelar V-000003
  await irA(page, 'Ventas');
  await abrirVenta(page, 'V-000003');
  await detalle(page, 'V-000003').getByRole('button', { name: 'Cancelar venta' }).click();
  const cancelar = page.getByRole('dialog', { name: /^Cancelar la venta V-000003/ });
  await cancelar.getByLabel('Motivo').fill('El cliente se fue');
  await capturar(page, 'ventas', '06-cancelar-dialogo');
  await cancelar.getByRole('button', { name: 'Cancelar venta' }).click();
  await expect(page.getByText('Cancelada por Dueño')).toBeVisible();
  await capturar(page, 'ventas', '07-cancelada');

  // Devolución parcial de V-000001 (solo la galleta)
  await abrirVenta(page, 'V-000001');
  await detalle(page, 'V-000001').getByRole('button', { name: 'Devolución' }).click();
  const devolucion = page.getByRole('dialog', { name: 'Devolución de la venta V-000001' });
  await devolucion.getByRole('button', { name: 'Devolver uno menos de Brownie' }).click();
  await devolucion.getByLabel('Motivo').fill('Estaba rota');
  await capturar(page, 'ventas', '08-devolucion-dialogo');
  await devolucion.getByRole('button', { name: 'Devolver', exact: true }).click();
  await expect(detalle(page, 'V-000001').getByRole('region', { name: 'Devoluciones' })).toContainText(
    'Estaba rota',
  );
  await capturar(page, 'ventas', '09-devuelta-parcial');
  await detalle(page, 'V-000001').getByRole('region', { name: 'Devoluciones' }).scrollIntoViewIfNeeded();
  await capturar(page, 'ventas', '10-devuelta-parcial-abajo');

  // Venta de una cuenta con dos comandas
  await abrirVenta(page, 'V-000005');
  await capturar(page, 'ventas', '04-venta-elegida');
  await detalle(page, 'V-000005').getByRole('region', { name: 'Cuenta' }).scrollIntoViewIfNeeded();
  await capturar(page, 'ventas', '05-detalle-cuenta');

  // Una venta sin conexión queda "Por subir"
  await context.setOffline(true);
  await vender(page, [['Postres', 'Brownie']]); // V-000006
  await irA(page, 'Ventas');
  await expect(page.getByRole('row').filter({ hasText: 'V-000006' })).toContainText('Por subir');
  await capturar(page, 'ventas', '03-ventas');
  await context.setOffline(false);
  await expect(page.getByRole('row').filter({ hasText: 'V-000006' })).not.toContainText('Por subir', {
    timeout: 20_000,
  });

  // Búsqueda sin resultados y filtro por estado
  await page.getByRole('searchbox', { name: 'Buscar folio' }).fill('999');
  await expect(page.getByText('No hay ventas con el folio')).toBeVisible();
  await capturar(page, 'ventas', '11-busqueda-sin-resultados');
  await page.getByRole('button', { name: 'Quitar filtros' }).click();
  await page.getByRole('button', { name: 'Rango personalizado' }).click();
  await page.getByLabel('Estado').selectOption('cancelada');
  await capturar(page, 'ventas', '12-filtros-y-fechas');
  await page.getByLabel('Estado').selectOption('');
  await page.getByRole('button', { name: 'Hoy', exact: true }).click();

  // Devoluciones con datos
  await page.getByRole('link', { name: 'Devoluciones', exact: true }).click();
  await expect(page.getByRole('row').filter({ hasText: 'V-000001' })).toBeVisible();
  await capturar(page, 'ventas', '13-devoluciones');

  // Ticket público (otro teléfono, sin sesión), cuando la venta ya subió
  await page.getByRole('row').filter({ hasText: 'V-000001' }).getByRole('link').click();
  const ventaId = new URL(page.url()).pathname.split('/').at(-1)!;
  const cliente = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
  await expect(async () => {
    await cliente.goto(`/t/${ventaId}`);
    await expect(cliente.getByRole('heading', { name: 'Ticket V-000001' })).toBeVisible({ timeout: 2_000 });
  }).toPass({ timeout: 20_000 });
  await capturar(cliente, 'ventas', '14-ticket-publico');
  await cliente.setViewportSize({ width: 390, height: 844 });
  await capturar(cliente, 'ventas', '15-ticket-publico-celular');
  await cliente.setViewportSize({ width: 1280, height: 800 });
  await cliente.goto(`/t/${crypto.randomUUID()}`);
  await expect(cliente.getByText('No encontramos este ticket.')).toBeVisible();
  await capturar(cliente, 'ventas', '16-ticket-publico-no-encontrado');
});
