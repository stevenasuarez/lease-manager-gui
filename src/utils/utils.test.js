import { formatNumberWithDots } from './utils';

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
