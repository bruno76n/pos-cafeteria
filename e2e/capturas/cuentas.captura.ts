import { expect, test, type Page } from '@playwright/test';
import {
  entrarCon,
  esperarSubida,
  irAVentaConCajaAbierta,
  panelVenta,
  PIN,
  prepararDispositivo,
} from '../ayudas';
import { capturar } from './capturar';

// Capturas de Cuentas abiertas (rediseño B): vacía, diálogo de nueva cuenta, varias cuentas de una
// caja, tiempos altos, caja cerrada y cuentas de varias cajas. El reloj de las tablets es falso
// para que las cuentas tengan minutos distintos (y las dos tablets marquen la misma hora).

const irACuentas = (page: Page) =>
  page
    .getByRole('navigation', { name: 'Secciones' })
    .getByRole('link', { name: /Cuentas$/ })
    .click();

const barraCuentas = (page: Page) => page.getByRole('navigation', { name: 'Cuentas abiertas' });

/** En Orden: agrega productos de una categoría, pone el nombre y (si se pide) los manda a cocina. */
async function pedir(
  page: Page,
  categoria: string,
  productos: string[],
  { nombre, enviar = true }: { nombre?: string; enviar?: boolean } = {},
) {
  await page.getByRole('tab', { name: categoria }).click();
  for (const p of productos) await page.getByRole('button', { name: new RegExp(`^${p}`) }).click();
  if (nombre) await panelVenta(page).getByPlaceholder('Nombre del cliente').fill(nombre);
  if (!enviar) return;
  const enviadas = panelVenta(page)
    .getByRole('list', { name: 'Enviado a cocina' })
    .getByText(/^Comanda/);
  const antes = await enviadas.count();
  await panelVenta(page)
    .getByRole('button', { name: /^Enviar a cocina/ })
    .click();
  await expect(enviadas).toHaveCount(antes + 1);
}

/** Desde Orden, "+ Nueva cuenta" de la barra: regresa al borrador sin cuenta. */
const otraCuenta = (page: Page) => barraCuentas(page).getByRole('button', { name: 'Nueva cuenta' }).click();

const filas = (page: Page) => page.getByRole('list', { name: 'Cuentas abiertas' }).getByRole('listitem');

test('cuentas abiertas', async ({ page, browser }) => {
  test.setTimeout(170_000);
  await page.clock.install();
  await prepararDispositivo(page, 'A', 'Caja 1');
  await entrarCon(page, PIN.dueno);
  await irAVentaConCajaAbierta(page);

  // Vacía.
  await irACuentas(page);
  await expect(page.getByText('No hay cuentas abiertas.')).toBeVisible();
  await capturar(page, 'cuentas', '1-vacia');

  // Diálogo de nueva cuenta, con nombre escrito.
  await page.getByRole('button', { name: 'Nueva cuenta' }).click();
  await page.getByRole('dialog', { name: 'Nueva cuenta' }).getByLabel('Nombre (opcional)').fill('Terraza');
  await capturar(page, 'cuentas', '2-nueva-cuenta');
  await page.getByRole('button', { name: 'Abrir cuenta' }).click();
  await expect(page).toHaveURL(/\/venta$/);
  await pedir(page, 'Alimentos', ['Croissant', 'Molletes']);

  // Luis: dos comandas y un brownie más por enviar.
  await page.clock.fastForward('03:00');
  await otraCuenta(page);
  await pedir(page, 'Postres', ['Brownie', 'Brownie', 'Pay de queso'], { nombre: 'Luis' });
  await page.clock.fastForward('02:00');
  await pedir(page, 'Postres', ['Galleta']);
  await pedir(page, 'Postres', ['Brownie'], { enviar: false });

  // Ana María: una comanda.
  await page.clock.fastForward('04:00');
  await otraCuenta(page);
  await pedir(page, 'Alimentos', ['Chapata', 'Bagel'], { nombre: 'Ana María' });

  // Una cuenta vacía, sin nombre, abierta desde Cuentas.
  await page.clock.fastForward('02:00');
  await irACuentas(page);
  await page.getByRole('button', { name: 'Nueva cuenta' }).click();
  await page.getByRole('button', { name: 'Abrir cuenta' }).click();
  await expect(page).toHaveURL(/\/venta$/);

  // Varias cuentas de una caja: Terraza pasa de 10 min (aviso).
  await page.clock.fastForward('00:20');
  await irACuentas(page);
  await expect(page.getByRole('heading', { name: 'Cuentas abiertas (4)' })).toBeVisible();
  await expect(filas(page).first()).toContainText(/1[0-4] min/);
  await capturar(page, 'cuentas', '3-una-caja');

  // Tiempos altos: 15 min o más en rojo, 10 a 14 en ámbar.
  await page.clock.fastForward('05:00');
  await expect(filas(page).first()).toContainText(/1[5-9] min/);
  await capturar(page, 'cuentas', '4-tiempos-altos');
  await esperarSubida(page);

  // Otra tablet con la caja cerrada: ve las cuentas de la Caja 1, pero no puede abrir ni cobrar.
  const contexto = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    hasTouch: true,
    locale: 'es-MX',
    timezoneId: 'America/Mexico_City',
  });
  const b = await contexto.newPage();
  await b.clock.install({ time: await page.evaluate(() => Date.now()) });
  await prepararDispositivo(b, 'B', 'Caja 2');
  await entrarCon(b, PIN.dueno);
  await irACuentas(b);
  await expect(filas(b)).toHaveCount(4, { timeout: 30_000 });
  await capturar(b, 'cuentas', '5-caja-cerrada');

  // La Caja 2 abre su caja y una cuenta: en la Caja 1 aparece la columna "Caja".
  await irAVentaConCajaAbierta(b);
  await pedir(b, 'Postres', ['Rol de canela', 'Pan de plátano'], { nombre: 'Rosa' });
  await esperarSubida(b);
  await expect(filas(page)).toHaveCount(5, { timeout: 30_000 });
  await page.clock.fastForward('01:00');
  await capturar(page, 'cuentas', '6-varias-cajas');

  // Tablet de 1024 y vertical: la tabla cabe sin desplazarse de lado (en vertical sin "Abierta").
  const desborde = () =>
    page.getByRole('list', { name: 'Cuentas abiertas' }).evaluate((l) => {
      const caja = l.parentElement!.parentElement!;
      return caja.scrollWidth - caja.clientWidth;
    });
  await page.setViewportSize({ width: 1024, height: 768 });
  expect(await desborde()).toBe(0);
  await capturar(page, 'cuentas', '7-tablet-1024');
  await page.setViewportSize({ width: 800, height: 1280 });
  expect(await desborde()).toBe(0);
  await capturar(page, 'cuentas', '8-vertical');
  await contexto.close();
});
