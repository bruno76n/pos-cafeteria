import { defineConfig, devices } from '@playwright/test';
import { PUERTO_API, PUERTO_APP } from './e2e/puertos';

// Capturas del rediseño (no son pruebas): `npm run capturas -- e2e/capturas/<área>.captura.ts`.
// Cada archivo guarda sus imágenes de 1280×800 en docs/diseno/capturas/<área>/.
const entorno = { API_PUERTO: String(PUERTO_API) };

export default defineConfig({
  testDir: 'e2e/capturas',
  testMatch: '*.captura.ts',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 180_000,
  reporter: [['list']],
  use: {
    ...devices['Desktop Chrome'],
    baseURL: `http://localhost:${PUERTO_APP}`,
    viewport: { width: 1280, height: 800 },
    hasTouch: true,
    locale: 'es-MX',
    timezoneId: 'America/Mexico_City',
  },
  webServer: [
    {
      command: 'tsx e2e/servidor.ts',
      url: `http://localhost:${PUERTO_API}/api/salud`,
      env: entorno,
      reuseExistingServer: false,
      stdout: 'pipe',
    },
    {
      command: `vite --port ${PUERTO_APP} --strictPort`,
      url: `http://localhost:${PUERTO_APP}`,
      env: entorno,
      reuseExistingServer: false,
    },
  ],
});
