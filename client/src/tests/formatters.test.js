import { describe, expect, test } from 'vitest';
import {
  formatCurrency,
  formatFrequency,
  formatMethod,
  formatPercent,
  getRiskBadgeClass,
} from '../utils/formatters';

describe('Frontend Formatters', () => {
  test('formats Indian currency and percentages cleanly', () => {
    expect(formatCurrency(25000)).toContain('25,000');
    expect(formatPercent(12.5)).toBe('12.5%');
    expect(formatPercent(12)).toBe('12%');
  });

  test('maps frequencies, methods, and risk badges accurately', () => {
    expect(formatFrequency('daily')).toBe('Daily');
    expect(formatMethod('compound')).toBe('Compound Interest');
    expect(getRiskBadgeClass('Critical')).toBe('badge-critical');
    expect(getRiskBadgeClass('Low')).toBe('badge-low');
  });
});
