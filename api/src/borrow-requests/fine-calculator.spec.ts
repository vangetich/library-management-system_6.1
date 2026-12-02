import { calculateFine } from './fine-calculator.js';

describe('calculateFine', () => {
  const due = new Date('2026-12-01T00:00:00Z');

  it('returns 0 for an on-time return', () => {
    expect(calculateFine(due, new Date('2026-11-28T00:00:00Z'), 5)).toBe(0);
    expect(calculateFine(due, due, 5)).toBe(0);
  });

  it('charges per started day for a late return', () => {
    expect(calculateFine(due, new Date('2026-12-04T00:00:00Z'), 5)).toBe(15);
    expect(calculateFine(due, new Date('2026-12-01T06:00:00Z'), 5)).toBe(5);
  });
});
