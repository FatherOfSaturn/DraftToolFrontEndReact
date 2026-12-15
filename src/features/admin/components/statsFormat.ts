/** Formats a stat value without crashing on null/undefined or strings. */
export function formatStat(value: number | null | undefined, fallback = '—'): string {
  const numeric = typeof value === 'string' ? Number(value) : value;
  return typeof numeric === 'number' && Number.isFinite(numeric)
    ? numeric.toLocaleString()
    : fallback;
}

/**
 * Tolerance for deployments that are still rolling out a field. The admin APIs
 * have used both names for the monthly donation figure, so read either and
 * never allow a missing field to crash the stats card.
 */
export function donationAmounts(stats: {
  totalDonated?: number | null;
  monthlyDonations?: number | null;
  currentMonthly?: number | null;
} | null): { total: number | null; monthly: number | null } {
  if (!stats) return { total: null, monthly: null };
  const total = typeof stats.totalDonated === 'number' ? stats.totalDonated : null;
  const monthly =
    typeof stats.monthlyDonations === 'number'
      ? stats.monthlyDonations
      : typeof stats.currentMonthly === 'number'
        ? stats.currentMonthly
        : null;
  return { total, monthly };
}
