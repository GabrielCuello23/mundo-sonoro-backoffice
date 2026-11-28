import { describe, expect, it } from 'vitest';
import { capitalizeFirstLetter, formatCurrency, formatNumber } from './utils';

describe('utils', () => {
  it('formatea moneda argentina', () => expect(formatCurrency(18500)).toContain('18.500'));
  it('formatea números con separadores locales', () => expect(formatNumber(1284)).toBe('1.284'));
  it('capitaliza solo la primera letra del nombre visible', () => {
    expect(capitalizeFirstLetter('programador')).toBe('Programador');
    expect(capitalizeFirstLetter('ñandú')).toBe('Ñandú');
    expect(capitalizeFirstLetter('')).toBe('');
  });
});
