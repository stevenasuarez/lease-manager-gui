import { formatNumberWithDots, toUpperCaseKeepingCursor } from './utils';

describe('formatNumberWithDots', () => {
  test('agrega puntos cada tres dígitos', () => {
    expect(formatNumberWithDots('1500000')).toBe('1.500.000');
  });

  test('no cambia números de tres dígitos o menos', () => {
    expect(formatNumberWithDots('950')).toBe('950');
  });

  test('vuelve a formatear un número que ya tenía puntos', () => {
    expect(formatNumberWithDots('1.50.0000')).toBe('1.500.000');
  });
});

describe('toUpperCaseKeepingCursor', () => {
  test('pasa el texto a mayúsculas, con tildes y ñ', () => {
    const input = document.createElement('input');
    input.value = 'ana gómez peña';
    expect(toUpperCaseKeepingCursor(input)).toBe('ANA GÓMEZ PEÑA');
    expect(input.value).toBe('ANA GÓMEZ PEÑA');
  });

  test('deja el cursor donde estaba al corregir en medio del texto', () => {
    const input = document.createElement('input');
    document.body.appendChild(input);
    input.value = 'ANxA';
    input.setSelectionRange(3, 3);
    toUpperCaseKeepingCursor(input);
    expect(input.value).toBe('ANXA');
    expect(input.selectionStart).toBe(3);
    input.remove();
  });
});
