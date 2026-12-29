import type { DonationStats } from '../model/adminTypes';

/** Formats a stat value without crashing on null/undefined or strings. */
export function formatStat(value: number | null | undefined, fallback = '-'): string {
  const numeric = typeof value === 'string' ? Number(value) : value;
  return typeof numeric === 'number' && Number.isFinite(numeric)
    ? numeric.toLocaleString()
    : fallback;
}

/**
 * Formats an integer amount in cents as US dollars for display,
 * e.g. 12500 -> "$125.00". Missing/malformed values render as "$-".
 */
export function formatCents(value: number | null | undefined, fallback = '$-'): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return (value / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
}

/**
 * Reads the donation aggregate from GET /admin/stats/donations.
 * Both figures are integer cents (totalDonatedCents, currentMonthlyCents).
 */
export function donationAmounts(stats: Partial<DonationStats> | null): {
  totalCents: number | null;
  monthlyCents: number | null;
} {
  if (!stats) return { totalCents: null, monthlyCents: null };
  return {
    totalCents: typeof stats.totalDonatedCents === 'number' ? stats.totalDonatedCents : null,
    monthlyCents: typeof stats.currentMonthlyCents === 'number' ? stats.currentMonthlyCents : null,
  };
}
