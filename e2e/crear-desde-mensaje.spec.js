// Prueba: "Crear desde mensaje" llena el formulario con el borrador de la IA,
// muestra lo que falta, reenvía con las respuestas y luego "Crear Contrato"
// guarda con el POST /contracts de siempre.
// No usa el backend ni la IA: sus respuestas se simulan. Capturas en screenshots/.
const { test, expect } = require('@playwright/test');

const borrador = {
  tenant: { name: 'Juan Pérez', idNumber: '1.070.977.204', idIssuePlace: 'Facatativá' },
  apartment: { flatNumber: '302', floor: '3' },
  initialDateNumber: '1',
  initialMonth: 'FEBRUARY',
  initialYear: '2027',
  rentalFee: 'UN MILLON DOSCIENTOS MIL PESOS',
  rentalFeeNumber: '1.200.000',
  payDayNumber: '5',
  payLimitDayNumber: '10',
  numberOfTenantsInNumbers: '2',
  accountType: 'Ahorros',
  bankName: 'Bancolombia',
  accountName: '123-456789-00',
  signingDayNumber: '20',
  signingMonth: 'DECEMBER',
  signingYear: '2026',
};

test('crear desde mensaje llena el formulario y pregunta lo que falta', async ({ page }) => {
  await page.route('**/apartments/occupied/false', (route) =>
    route.fulfill({ json: [{ id: 1, flatNumber: '302', inventory: 'Nevera y estufa' }] })
  );

  // Primera respuesta: falta la duración. Segunda (con la respuesta): lista.
  const pedidos = [];
  await page.route('**/contracts/draft-from-message', async (route) => {
    const body = route.request().postDataJSON();
    pedidos.push(body);
    await new Promise((r) => setTimeout(r, 800)); // la IA tarda un poco
    if (!body.followUp) {
      return route.fulfill({
        json: {
          status: 'NEEDS_INFO',
          draft: borrador,
          questions: ['¿Cuántos meses dura el contrato?'],
          notes: ['Cuenta bancaria copiada de su contrato más reciente.', 'Fecha de firma: hoy (2026-12-20). Cámbiela si firma otro día.'],
          missingFields: ['contractDurationInNumbers'],
        },
      });
    }
    return route.fulfill({
      json: { status: 'READY', draft: { ...borrador, contractDurationInNumbers: '12' }, questions: [], notes: [], missingFields: [] },
    });
  });

  let contratoEnviado = null;
  await page.route('**/contracts', (route) => {
    contratoEnviado = route.request().postDataJSON();
    return route.fulfill({
      status: 201,
      contentType: 'text/plain',
      headers: { Location: '/contracts/45/document', 'Access-Control-Expose-Headers': 'Location' },
      body: 'Contrato generado con éxito',
    });
  });

  await page.goto('/create-contract');
  await expect(page.locator('#flatNumber option[value="302"]')).toHaveCount(1);
  await page.screenshot({ path: 'screenshots/mensaje-1-boton.png' });

  await page.getByRole('button', { name: /Crear desde mensaje/ }).click();
  await page.getByLabel('Mensaje', { exact: true }).fill(
    'Juan Pérez cc 1.070.977.204 de Facatativá, apto 302 desde el 1 de febrero, 1.200.000, paga los 5, son 2'
  );
  await page.getByRole('button', { name: 'Llenar con IA' }).click();

  // Mientras espera: botón desactivado y aviso.
  await expect(page.getByRole('button', { name: 'Llenando…' })).toBeDisabled();
  await page.screenshot({ path: 'screenshots/mensaje-2-cargando.png' });

  // Llega el borrador: formulario lleno y preguntas arriba.
  await expect(page.getByText('Formulario llenado en parte')).toBeVisible();
  await expect(page.locator('#tenantName')).toHaveValue('JUAN PÉREZ');
  await expect(page.locator('#flatNumber')).toHaveValue('302');
  await expect(page.locator('#rentalFeeNumber')).toHaveValue('1.200.000');
  await expect(page.locator('#contractDurationInNumbers')).toHaveValue('');
  await page.screenshot({ path: 'screenshots/mensaje-3-preguntas.png', fullPage: true });

  // Responde y reenvía.
  await page.getByLabel('¿Cuántos meses dura el contrato?').fill('12');
  await page.getByRole('button', { name: 'Enviar respuestas' }).click();
  await expect(page.getByText('Formulario llenado. Revise')).toBeVisible();
  await expect(page.locator('#contractDurationInNumbers')).toHaveValue('12');
  expect(pedidos[1].followUp).toEqual([{ question: '¿Cuántos meses dura el contrato?', answer: '12' }]);
  expect(contratoEnviado).toBeNull(); // la IA no guarda nada
  await page.screenshot({ path: 'screenshots/mensaje-4-listo.png', fullPage: true });

  // Ella revisa y guarda con el botón de siempre.
  await page.getByRole('button', { name: 'Crear Contrato' }).click();
  await expect(page.getByRole('status')).toContainText('Contrato generado con éxito');
  expect(contratoEnviado.tenant.name).toBe('JUAN PÉREZ');
  expect(contratoEnviado.apartment.flatNumber).toBe('302');
  expect(contratoEnviado.contractDurationInNumbers).toBe('12');
  expect(contratoEnviado.initialMonth).toBe('FEBRUARY');
  expect(contratoEnviado.rentalFee).toBe('UN MILLON DOSCIENTOS MIL PESOS');
});

test('crear desde mensaje muestra un error amable si la IA no está configurada', async ({ page }) => {
  await page.route('**/apartments/occupied/false', (route) => route.fulfill({ json: [] }));
  await page.route('**/contracts/draft-from-message', (route) =>
    route.fulfill({ status: 503, json: { error: 'AI_NOT_CONFIGURED', message: 'no key' } })
  );

  await page.goto('/create-contract');
  await page.getByRole('button', { name: /Crear desde mensaje/ }).click();
  await page.getByLabel('Mensaje', { exact: true }).fill('apto 302');
  await page.getByRole('button', { name: 'Llenar con IA' }).click();

  await expect(page.getByRole('alert')).toContainText('falta la clave de la API');
  await page.screenshot({ path: 'screenshots/mensaje-5-error.png' });
});
