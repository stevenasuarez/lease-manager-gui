import { monthToNumber, parseDate } from './ContractDetails';

describe('monthToNumber', () => {
  test('convierte los meses en español a su número', () => {
    expect(monthToNumber('ENERO')).toBe(1);
    expect(monthToNumber('MARZO')).toBe(3);
    expect(monthToNumber('DICIEMBRE')).toBe(12);
  });

  test('no distingue mayúsculas de minúsculas', () => {
    expect(monthToNumber('septiembre')).toBe(9);
  });

  test('si no reconoce el mes devuelve enero (1)', () => {
    expect(monthToNumber('XYZ')).toBe(1);
  });
});

describe('parseDate', () => {
  test('arma la fecha con un mes en español', () => {
    const date = parseDate('15', 'MARZO', '2025');
    expect(date.getFullYear()).toBe(2025);
    expect(date.getMonth()).toBe(2); // marzo (los meses de Date van de 0 a 11)
    expect(date.getDate()).toBe(15);
  });
});

// BUG CONOCIDO: CreateContractForm.js y el botón "Guardar cambios" de
// ContractDetails.js envían el mes en inglés (toLocaleString('en-US')),
// por ejemplo "MARCH". Pero monthToNumber solo conoce los meses en español,
// así que un contrato creado en marzo se abre en el editor como si fuera enero.
//
// Estas pruebas describen el comportamiento ACTUAL (incorrecto). Cuando se
// corrija el bug, deben fallar: cambia el valor esperado por el mes correcto.
describe('BUG: meses en inglés enviados al crear un contrato', () => {
  test('el formulario de creación genera el mes en inglés', () => {
    const fechaMarzo = new Date(2025, 2, 15);
    const mesEnviado = fechaMarzo
      .toLocaleString('en-US', { month: 'long' })
      .toUpperCase(); // mismo código que CreateContractForm.js
    expect(mesEnviado).toBe('MARCH');
  });

  test('"MARCH" se lee como enero en vez de marzo', () => {
    expect(monthToNumber('MARCH')).toBe(1); // debería ser 3
    expect(parseDate('15', 'MARCH', '2025').getMonth()).toBe(0); // debería ser 2
  });
});
