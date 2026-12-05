import { expect, test } from '@playwright/test';
import { entrarCon, PIN, prepararDispositivo } from './ayudas';

test('el indicador avisa cuando no hay conexión', async ({ page, context }) => {
  await prepararDispositivo(page, 'Q');
  await entrarCon(page, PIN.dueno);
  await expect(page.getByRole('status').filter({ hasText: 'En línea' })).toBeVisible();
  await context.setOffline(true);
  await expect(page.getByRole('status').filter({ hasText: 'Sin conexión' })).toBeVisible();
  await expect(
    page.getByText('Sin conexión. Las ventas se guardan en esta tablet y se suben solas.'),
  ).toBeVisible();
  await context.setOffline(false);
  await expect(page.getByRole('status').filter({ hasText: 'En línea' })).toBeVisible();
});

test('un error del servidor al bajar dice "Error de sincronización", no "Sin conexión"', async ({ page }) => {
  await prepararDispositivo(page, 'Q');
  await entrarCon(page, PIN.dueno);
  await expect(page.getByRole('status').filter({ hasText: 'En línea' })).toBeVisible();
  await page.route('**/api/sync/pull**', (route) =>
    route.fulfill({ status: 500, json: { error: 'Error del servidor.' } }),
  );
  // Al enfocar la ventana se sincroniza.
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(page.getByRole('status').filter({ hasText: 'Error de sincronización' })).toBeVisible();
  await expect(page.getByText('Sin conexión')).toHaveCount(0);
  // El Administrador ve el detalle y puede reintentar.
  await expect(page.getByText('Al bajar: Error del servidor. (500)')).toBeVisible();
  await page.unroute('**/api/sync/pull**');
  await page.getByRole('button', { name: 'Reintentar' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'En línea' })).toBeVisible();
  await expect(page.getByText('Error de sincronización')).toHaveCount(0);
});
