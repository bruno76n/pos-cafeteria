import { test } from '@playwright/test';
import { entrarCon, irAVentaConCajaAbierta, PIN, prepararDispositivo } from '../ayudas';
import { capturar } from './capturar';

// Capturas de la base (21.0): el muestrario de componentes y la app con el Shell nuevo.
test('base visual B', async ({ page }) => {
  await page.goto('/componentes');
  await capturar(page, 'base', 'componentes');
  await prepararDispositivo(page, 'A', 'Caja 1');
  await entrarCon(page, PIN.dueno);
  await capturar(page, 'base', 'resumen');
  await irAVentaConCajaAbierta(page);
  await capturar(page, 'base', 'orden');
});
