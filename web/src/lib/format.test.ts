import { describe, expect, it } from 'vitest';

import { formatPay, parsePesos, parseStack } from './format';

describe('formatPay', () => {
  it('formats ranges, one-sided pay and missing pay', () => {
    expect(formatPay(30000, 45000)).toBe('₱30,000–45,000');
    expect(formatPay(50000, 50000)).toBe('₱50,000');
    expect(formatPay(30000, null)).toBe('From ₱30,000');
    expect(formatPay(null, 50000)).toBe('Up to ₱50,000');
    expect(formatPay(null, null)).toBe('Pay not stated');
  });
});

describe('parsePesos', () => {
  it('accepts the ways people write pay', () => {
    expect(parsePesos('45000')).toBe(45000);
    expect(parsePesos('45,000')).toBe(45000);
    expect(parsePesos('₱ 45,000')).toBe(45000);
    expect(parsePesos('45k')).toBe(45000);
    expect(parsePesos('27.5K')).toBe(27500);
    expect(parsePesos('  ')).toBeNull();
  });

  it('flags anything else', () => {
    expect(parsePesos('negotiable')).toBeNaN();
    expect(parsePesos('-5000')).toBeNaN();
    expect(parsePesos('30-45k')).toBeNaN();
  });
});

describe('parseStack', () => {
  it('splits on commas and new lines and drops blanks', () => {
    expect(parseStack('TypeScript, React,\nFastAPI, ,')).toEqual([
      'TypeScript',
      'React',
      'FastAPI',
    ]);
  });
});
