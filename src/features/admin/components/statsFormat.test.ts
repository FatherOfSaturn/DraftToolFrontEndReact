import { describe, expect, it } from 'vitest';
import { donationAmounts, formatStat } from './statsFormat';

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

describe('donationAmounts', () => {
  it('accepts the documented monthly field', () => {
    expect(donationAmounts({ totalDonated: 50, monthlyDonations: 40 })).toEqual({
      total: 50,
      monthly: 40,
    });
  });

  it('accepts the legacy currentMonthly field while the backend rolls out', () => {
    expect(
      donationAmounts({ totalDonated: 50, currentMonthly: 40 } as never)
    ).toEqual({ total: 50, monthly: 40 });
  });

  it('returns nulls for a missing payload instead of crashing', () => {
    expect(donationAmounts(null)).toEqual({ total: null, monthly: null });
    expect(donationAmounts({} as never)).toEqual({ total: null, monthly: null });
  });
});
