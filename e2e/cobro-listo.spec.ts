import { expect, test } from '@playwright/test';
import {
  cancelarCuentasAbiertas,
  conectarBluetoothAutomatico,
  entrarCon,
  irAVentaConCajaAbierta,
  panelVenta,
  PIN,
  prepararDispositivo,
  simularBluetooth,
} from './ayudas';

test.afterEach(async ({ request }) => cancelarCuentasAbiertas(request));

test('cobrar una cuenta con algo sin enviar imprime la comanda y también el ticket (Bluetooth)', async ({
  page,
}) => {
  // Fase 20.3: al tocar "Cobrar" se envía lo pendiente (sale su comanda) y al confirmar el pago sale
  // el ticket mientras la comanda sigue escribiéndose. Sin cola, Bluetooth rechazaba la segunda
  // escritura y el ticket no salía.
  const impreso = await simularBluetooth(page);
  await prepararDispositivo(page, 'Y', 'Caja Y');
  await entrarCon(page, PIN.dueno);
  await conectarBluetoothAutomatico(page);
  await irAVentaConCajaAbierta(page);
  await page.getByRole('tab', { name: 'Postres' }).click();
  await page.getByRole('button', { name: /^Brownie/ }).click();
  await panelVenta(page).getByPlaceholder('Nombre del cliente').fill('Itzel');
  await panelVenta(page).getByRole('button', { name: 'Enviar a cocina' }).click();
  await expect.poll(impreso).toContain('Comanda 1');

  await page.getByRole('button', { name: /^Brownie/ }).click();
  await panelVenta(page)
    .getByRole('button', { name: /^Cobrar/ })
    .click();
  const cobro = page.getByRole('dialog', { name: 'Cobro', exact: true });
  await cobro.getByRole('button', { name: 'Exacto' }).click();
  await cobro.getByRole('button', { name: 'Confirmar cobro' }).click();
  const listo = page.getByRole('dialog', { name: 'Cobro listo' });
  await expect(listo.getByRole('status')).toHaveText('Ticket enviado a la impresora', { timeout: 10_000 });
  expect(await impreso()).toContain('Folio: Y-');
  // La comanda 2 salió completa antes que el ticket.
  const texto = await impreso();
  expect(texto.indexOf('Comanda 2')).toBeGreaterThan(-1);
  expect(texto.indexOf('Comanda 2')).toBeLessThan(texto.indexOf('Folio: Y-'));
});
