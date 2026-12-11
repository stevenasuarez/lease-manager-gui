// Prueba: después de crear un contrato aparece el mensaje de éxito en la página,
// y "Ver contrato" muestra el .docx en una ventana de solo lectura.
// No usa el backend: sus respuestas se simulan. Capturas en screenshots/.
const path = require('path');
const { test, expect } = require('@playwright/test');

const documentoEjemplo = path.join(__dirname, 'fixtures', 'contrato-ejemplo.docx');

test('crear contrato muestra "Ver contrato" y la vista previa del documento', async ({ page }) => {
  await page.route('**/apartments/occupied/false', (route) =>
    route.fulfill({ json: [{ id: 1, flatNumber: '101', inventory: 'Nevera y estufa' }] })
  );
  // POST /contracts: mismo texto de siempre + encabezado Location con el id 44.
  await page.route('**/contracts', (route) =>
    route.fulfill({
      status: 201,
      contentType: 'text/plain',
      headers: { Location: '/contracts/44/document', 'Access-Control-Expose-Headers': 'Location' },
      body: 'Contrato generado con éxito',
    })
  );
  // GET /contracts/44/document: devuelve un .docx de ejemplo.
  await page.route('**/contracts/44/document', (route) =>
    route.fulfill({
      path: documentoEjemplo,
      contentType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    })
  );

  await page.goto('/create-contract');
  await page.locator('#tenantName').fill('Ana Gómez');
  await page.locator('#flatNumber').selectOption('101');
  await page.locator('#rentalFee').fill('NOVECIENTOS');
  await page.getByRole('button', { name: 'Crear Contrato' }).click();

  // Mensaje de éxito en la página (ya no es una alerta del navegador).
  const mensaje = page.getByRole('status');
  await expect(mensaje).toContainText('Contrato generado con éxito');
  await expect(mensaje).toContainText('Inquilino: Ana Gómez');
  await expect(mensaje).toContainText('Apartamento: 101');
  await expect(mensaje).toContainText('NOVECIENTOS MIL PESOS');
  await mensaje.scrollIntoViewIfNeeded();
  await page.screenshot({ path: 'screenshots/3-contrato-creado.png' });

  // Vista previa de solo lectura.
  await page.getByRole('button', { name: 'Ver contrato' }).click();
  const ventana = page.getByRole('dialog');
  await expect(ventana).toContainText('Contrato 44 (solo lectura)');
  await expect(ventana).toContainText('CONTRATO DE ARRENDAMIENTO DE VIVIENDA URBANA');
  await page.screenshot({ path: 'screenshots/4-vista-previa.png' });

  // La zona del documento se puede desplazar.
  const cuerpo = page.locator('.contract-preview-body');
  await cuerpo.evaluate((el) => el.scrollTo(0, el.scrollHeight));
  expect(await cuerpo.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  await page.screenshot({ path: 'screenshots/5-vista-previa-desplazada.png' });

  await ventana.getByRole('button', { name: 'Cerrar' }).click();
  await expect(ventana).toHaveCount(0);

  // "Descargar" guarda el archivo como contrato-44.docx.
  const [descarga] = await Promise.all([
    page.waitForEvent('download'),
    mensaje.getByRole('button', { name: 'Descargar' }).click(),
  ]);
  expect(descarga.suggestedFilename()).toBe('contrato-44.docx');
});
