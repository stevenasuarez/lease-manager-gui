// Prueba: la página "Contratos" (lista). Buscar, pestañas, panel con datos del
// arrendatario, vista previa del contrato y terminar con confirmación.
// No usa el backend: sus respuestas se simulan. Capturas en screenshots/.
const path = require('path');
const { test, expect } = require('@playwright/test');

const documentoEjemplo = path.join(__dirname, 'fixtures', 'contrato-ejemplo.docx');

const contrato = (id, flatNumber, tenantName, rentalFeeNumber, isActive, endYear) => ({
  id, flatNumber, tenantName, rentalFeeNumber, isActive,
  contractDuration: 12, payDayNumber: '5', payLimitDayNumber: '10', numberOfTenantsInNumbers: '2',
  initialDateNumber: '1', initialMonth: 'agosto', initialYear: String(endYear - 1),
  endDateNumber: '31', endMonth: 'julio', endYear: String(endYear),
  signingDayNumber: '28', signingMonth: 'julio', signingYear: String(endYear - 1),
});

test('lista de contratos: buscar, ver datos, ver contrato y terminar', async ({ page }) => {
  let contratos = [
    contrato(2, '201', 'CARLOS ANDRÉS PÉREZ', '1500000', true, 2027),
    contrato(1, '101', 'MARÍA FERNANDA LÓPEZ', '1200000', true, 2027),
    contrato(3, '302', 'ANA LUCÍA TORRES', '1400000', true, 2027),
    contrato(4, '102', 'PEDRO GÓMEZ', '1100000', false, 2025),
  ];
  let borrado = null;

  await page.route('**/details', (route) => route.fulfill({ json: contratos }));
  await page.route('**/contractDetails/*', (route) =>
    route.fulfill({ json: { tenantIdNumber: '1020456789', tenantIdIssuePlace: 'BOGOTÁ' } })
  );
  await page.route('**/contracts/2/document', (route) =>
    route.fulfill({
      path: documentoEjemplo,
      contentType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    })
  );
  await page.route('**/contracts/2', (route) => {
    borrado = route.request().method();
    contratos = contratos.map((c) => (c.id === 2 ? { ...c, isActive: false } : c));
    return route.fulfill({ status: 200, body: '' });
  });

  await page.goto('/view-contracts');

  // Abre en "Activos", ordenado por apartamento, canon con $ y puntos.
  await expect(page.getByRole('tab', { name: 'Activos (3)' })).toHaveAttribute('aria-selected', 'true');
  const filas = page.locator('.contracts-table tbody tr');
  await expect(filas).toHaveCount(3);
  await expect(filas.nth(0)).toContainText('101');
  await expect(filas.nth(1)).toContainText('$1.500.000');
  await page.screenshot({ path: 'screenshots/lista-1-activos.png' });

  // Buscar por apartamento.
  await page.getByLabel('Buscar por apartamento o arrendatario').fill('302');
  await expect(filas).toHaveCount(1);
  await expect(filas.first()).toContainText('ANA LUCÍA TORRES');
  await page.getByLabel('Buscar por apartamento o arrendatario').fill('');

  // Pestaña Terminados.
  await page.getByRole('tab', { name: 'Terminados (1)' }).click();
  await expect(filas.first()).toContainText('PEDRO GÓMEZ');
  await page.getByRole('tab', { name: 'Activos (3)' }).click();

  // Panel con los datos del arrendatario.
  await page.getByRole('button', { name: 'Ver apartamento 201' }).click();
  const panel = page.getByRole('dialog', { name: 'Apartamento 201' });
  await expect(panel).toContainText('1020456789');
  await expect(panel).toContainText('Día 5 (máximo día 10)');
  await page.screenshot({ path: 'screenshots/lista-2-panel.png' });

  // Vista previa del Word.
  await panel.getByRole('button', { name: 'Ver contrato' }).click();
  const vista = page.getByRole('dialog', { name: /solo lectura/ });
  await expect(vista).toContainText('CONTRATO DE ARRENDAMIENTO DE VIVIENDA URBANA');
  await page.screenshot({ path: 'screenshots/lista-3-vista-previa.png' });
  await vista.getByRole('button', { name: 'Cerrar' }).click();

  // Terminar: primero confirma.
  await panel.getByRole('button', { name: 'Terminar contrato y liberar apartamento' }).click();
  const confirmar = page.getByRole('alertdialog');
  await expect(confirmar).toContainText('disponible para arrendar');
  await page.screenshot({ path: 'screenshots/lista-4-confirmar.png' });
  await confirmar.getByRole('button', { name: 'Sí, terminar contrato' }).click();

  await expect(page.getByRole('status')).toContainText('El apartamento 201 quedó disponible para arrendar');
  expect(borrado).toBe('DELETE');
  await expect(page.getByRole('tab', { name: 'Terminados (2)' })).toBeVisible();
  await expect(filas).toHaveCount(2);
  await page.screenshot({ path: 'screenshots/lista-5-terminado.png' });
});
