import { describe, expect, it } from 'vitest';
import { donationAmounts, formatCents, formatStat } from './statsFormat';

describe('formatStat', () => {
  it('formats finite numbers', () => {
    expect(formatStat(1234)).toBe((1234).toLocaleString());
    expect(formatStat(0)).toBe('0');
  });

  it('never throws on missing or malformed values', () => {
    expect(formatStat(undefined)).toBe('—');
    expect(formatStat(null)).toBe('—');
    expect(formatStat(Number.NaN)).toBe('—');
    expect(formatStat('not a number' as unknown as number)).toBe('—');
  });
});

describe('formatCents', () => {
  it('formats integer cents as US dollars', () => {
    expect(formatCents(12500)).toBe('$125.00');
    expect(formatCents(0)).toBe('$0.00');
    expect(formatCents(250)).toBe('$2.50');
    expect(formatCents(1250000)).toBe('$12,500.00');
  });

  it('falls back for missing or malformed values', () => {
    expect(formatCents(undefined)).toBe('$—');
    expect(formatCents(null)).toBe('$—');
    expect(formatCents(Number.NaN)).toBe('$—');
  });
});

describe('donationAmounts', () => {
  it('reads the documented cents fields from /admin/stats/donations', () => {
    expect(
      donationAmounts({ totalDonatedCents: 12500, currentMonthlyCents: 4000 })
    ).toEqual({ totalCents: 12500, monthlyCents: 4000 });
  });

  it('returns nulls for a missing payload instead of crashing', () => {
    expect(donationAmounts(null)).toEqual({ totalCents: null, monthlyCents: null });
    expect(donationAmounts({})).toEqual({ totalCents: null, monthlyCents: null });
  });
});
