// Prueba: se pueden llenar todos los campos del formulario "Crear contrato".
// No usa base de datos ni backend: la lista de apartamentos se simula.
// Guarda capturas de pantalla en la carpeta screenshots/.
const { test, expect } = require('@playwright/test');

const apartamentosFalsos = [
  { id: 1, flatNumber: '101', inventory: 'Nevera y estufa' },
  { id: 2, flatNumber: '202', inventory: 'Estufa' },
];

test('se pueden llenar todos los campos del formulario de contrato', async ({ page }) => {
  // Simula el backend: responde la lista de apartamentos libres.
  await page.route('**/apartments/occupied/false', (route) =>
    route.fulfill({ json: apartamentosFalsos })
  );

  await page.goto('/create-contract');
  await expect(page.getByRole('heading', { name: 'Datos del Inquilino' })).toBeVisible();
  await page.screenshot({ path: 'screenshots/1-formulario-vacio.png', fullPage: true });

  // Campos de texto: [id del campo, valor que escribimos, valor que debe quedar]
  const campos = [
    ['tenantName', 'ana gómez', 'ANA GÓMEZ'], // la app lo pasa a MAYÚSCULAS
    ['tenantIdNumber', '1020304050', '1.020.304.050'], // la app agrega los puntos
    ['tenantIdIssuePlace', 'bogotá', 'BOGOTÁ'],
    ['contractDurationInNumbers', '12', '12'],
    ['rentalFee', 'novecientos', 'NOVECIENTOS'],
    ['rentalFeeNumber', '900000', '900.000'], // la app agrega los puntos
    ['payDayNumber', '5', '5'],
    ['payLimitDayNumber', '10', '10'],
    ['accountType', 'ahorros', 'AHORROS'],
    ['bankName', 'banco de bogota', 'BANCO DE BOGOTA'],
    ['accountName', '035489582', '035489582'],
    ['numberOfTenantsInNumbers', '2', '2'],
  ];

  for (const [id, escrito] of campos) {
    await page.locator(`#${id}`).fill(escrito);
  }

  // Lista desplegable de apartamentos (viene del backend simulado).
  await page.locator('#flatNumber').selectOption('101');

  // Las dos fechas (DatePicker). Formato MM/DD/AAAA.
  const fechas = page.locator('.react-datepicker__input-container input');
  await expect(fechas).toHaveCount(2);
  await fechas.nth(0).fill('03/15/2025'); // fecha de inicio
  await fechas.nth(0).press('Enter');
  await fechas.nth(1).fill('03/10/2025'); // fecha de firma
  await fechas.nth(1).press('Enter');

  // Verifica que cada campo quedó con su valor.
  for (const [id, , esperado] of campos) {
    await expect(page.locator(`#${id}`), `campo ${id}`).toHaveValue(esperado);
  }
  await expect(page.locator('#flatNumber')).toHaveValue('101');
  await expect(fechas.nth(0)).toHaveValue('03/15/2025');
  await expect(fechas.nth(1)).toHaveValue('03/10/2025');

  await page.screenshot({ path: 'screenshots/2-formulario-lleno.png', fullPage: true });
  // No se pulsa "Crear Contrato": no queremos guardar nada.
});
