// Configuración de Playwright para las pruebas de pantalla (carpeta e2e/).
// Corre con: npm run test:form
const { defineConfig, devices } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './e2e',
  timeout: 60 * 1000,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://localhost:3000',
    viewport: { width: 1280, height: 900 },
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  // Levanta la app con "npm start" si no está corriendo ya.
  // No necesita el backend: la prueba simula sus respuestas.
  webServer: {
    command: 'npm start',
    url: 'http://localhost:3000',
    reuseExistingServer: true,
    timeout: 120 * 1000,
    env: { BROWSER: 'none' },
  },
});
