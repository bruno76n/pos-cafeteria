import type { Page } from '@playwright/test';

/**
 * Guarda una captura de 1280×800 de la pantalla actual en docs/diseno/capturas/<área>/<nombre>.png.
 * Espera a que la fuente y las animaciones terminen para que la imagen sea estable.
 */
export async function capturar(page: Page, area: string, nombre: string) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  await page.screenshot({ path: `docs/diseno/capturas/${area}/${nombre}.png`, animations: 'disabled' });
}
