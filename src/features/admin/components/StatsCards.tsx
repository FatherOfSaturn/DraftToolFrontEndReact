import { useEffect, useState } from 'react';
import { adminApi } from '../api/adminApi';
import {
  DRAFT_STAT_TYPES,
  type DonationStats,
  type DraftStatType,
  type DraftStats,
} from '../model/adminTypes';
import type { SupportRequest } from '../../feature-requests/api/supportApi';
import { donationAmounts, formatCents, formatStat } from './statsFormat';

interface StatsCardsProps {
  supportRequests: SupportRequest[];
}

type DraftCounts = Record<DraftStatType, DraftStats>;

export function StatsCards({ supportRequests }: StatsCardsProps) {
  const [donations, setDonations] = useState<DonationStats | null>(null);
  const [drafts, setDrafts] = useState<DraftCounts | null>(null);
  const [accountCount, setAccountCount] = useState<number | null>(null);
  const [statsError, setStatsError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    function handleFailure(error: unknown) {
      if (cancelled) return;
      setStatsError(error instanceof Error ? error.message : 'Could not load admin stats.');
    }

    // Each card loads independently so one failing endpoint (for example a
    // feature that is not deployed yet) does not blank the others.
    void adminApi.getDonationStats().then((stats) => !cancelled && setDonations(stats), handleFailure);
    void adminApi.getAccountCount().then((count) => !cancelled && setAccountCount(count), handleFailure);

    void Promise.all(
      DRAFT_STAT_TYPES.map((draftType) => adminApi.getDraftStats(draftType))
    ).then(
      ([pyramid, classic, burn]) => {
        if (!cancelled) setDrafts({ pyramid, classic, burn });
      },
      handleFailure
    );

    return () => {
      cancelled = true;
    };
  }, []);

  const amounts = donationAmounts(donations);

  const bugTotal = supportRequests.filter((r) => r.type === 'bug_fix').length;
  const bugFixed = supportRequests.filter((r) => r.type === 'bug_fix' && r.status === 'completed').length;
  const featTotal = supportRequests.filter((r) => r.type === 'new_feature').length;
  const featFixed = supportRequests.filter((r) => r.type === 'new_feature' && r.status === 'completed').length;

  const statusCounts = {
    new: supportRequests.filter((r) => r.status === 'new').length,
    in_progress: supportRequests.filter((r) => r.status === 'in_progress').length,
    blocked: supportRequests.filter((r) => r.status === 'blocked').length,
    completed: supportRequests.filter((r) => r.status === 'completed').length,
    deleted: supportRequests.filter((r) => r.status === 'deleted').length,
  };

  const totalGames = drafts
    ? DRAFT_STAT_TYPES.reduce((sum, type) => sum + (drafts[type]?.totalGames ?? 0), 0)
    : null;
  const completedGames = drafts
    ? DRAFT_STAT_TYPES.reduce((sum, type) => sum + (drafts[type]?.gamesCompleted ?? 0), 0)
    : null;

  return (
    <div className="flex flex-col gap-sm">
      {statsError && (
        <p className="text-sm text-error" role="alert">
          Some admin stats could not be loaded: {statsError}
        </p>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-md">
        {/* Donation Overview */}
        <div className="bg-surface-container-low p-md rounded-2xl flex flex-col gap-sm border border-outline-variant/10">
          <div className="flex items-center gap-sm">
            <span className="material-symbols-outlined text-tertiary">payments</span>
            <h3 className="font-label-sm text-outline uppercase tracking-widest">Donation Overview</h3>
          </div>
          <div className="grid grid-cols-2 gap-md mt-xs">
            <div className="flex flex-col">
              <span className="font-display text-on-surface text-2xl">
                {formatCents(amounts.totalCents)}
              </span>
              <span className="font-label-sm text-outline">Total Donated</span>
            </div>
            <div className="flex flex-col">
              <span className="font-display text-secondary text-2xl">
                {formatCents(amounts.monthlyCents)}
              </span>
              <span className="font-label-sm text-outline">This Month</span>
            </div>
          </div>
        </div>

        {/* Accounts */}
        <div className="bg-surface-container-low p-md rounded-2xl flex flex-col gap-sm border border-outline-variant/10">
          <div className="flex items-center gap-sm">
            <span className="material-symbols-outlined text-primary">group</span>
            <h3 className="font-label-sm text-outline uppercase tracking-widest">Accounts</h3>
          </div>
          <div className="flex flex-col mt-xs">
            <span className="font-display text-on-surface text-2xl">
              {formatStat(accountCount)}
            </span>
            <span className="font-label-sm text-outline">Total Accounts Created</span>
          </div>
        </div>

        {/* Support Overview */}
        <div className="bg-surface-container-low p-md rounded-2xl flex flex-col gap-sm border border-outline-variant/10">
          <div className="flex items-center gap-sm">
            <span className="material-symbols-outlined text-primary">forum</span>
            <h3 className="font-label-sm text-outline uppercase tracking-widest">Support Overview</h3>
          </div>
          <div className="grid grid-cols-2 gap-md mt-xs">
            <SupportMiniBar label="Bugs" fixed={bugFixed} total={bugTotal} color="error" />
            <SupportMiniBar label="Features" fixed={featFixed} total={featTotal} color="primary" />
          </div>
          <div className="mt-sm pt-sm border-t border-outline-variant/10 grid grid-cols-5 gap-xs">
            <StatusCount label="Open" count={statusCounts.new} color="text-on-surface" />
            <StatusCount label="In Prog" count={statusCounts.in_progress} color="text-primary" />
            <StatusCount label="Blocked" count={statusCounts.blocked} color="text-error" />
            <StatusCount label="Resolved" count={statusCounts.completed} color="text-secondary" />
            <StatusCount label="Deleted" count={statusCounts.deleted} color="text-outline" />
          </div>
        </div>

        {/* Draft Types */}
        <div className="bg-surface-container-low p-md rounded-2xl border border-outline-variant/10 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-sm mb-md">
            <div className="flex items-center gap-sm">
              <span className="material-symbols-outlined text-secondary">analytics</span>
              <h3 className="font-label-sm text-outline uppercase tracking-widest">Draft Types</h3>
            </div>
            <span className="font-label-sm text-outline">
              {drafts ? `${formatStat(completedGames)} / ${formatStat(totalGames)} done` : '-'}
            </span>
          </div>
          <div className="flex items-center gap-md">
            <div className="relative w-28 h-28 flex-shrink-0">
              <DonutChart counts={drafts} />
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-[10px] text-outline uppercase tracking-tighter leading-none">Games</span>
                <span className="font-headline-md text-primary text-sm">
                  {formatStat(totalGames)}
                </span>
              </div>
            </div>
            <div className="flex flex-col gap-xs flex-1">
              <FormatLegend label="Pyramid" stats={drafts?.pyramid} color="bg-primary" />
              <FormatLegend label="Classic" stats={drafts?.classic} color="bg-secondary" />
              <FormatLegend label="Burn" stats={drafts?.burn} color="bg-tertiary" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function SupportMiniBar({ label, fixed, total, color }: { label: string; fixed: number; total: number; color: string }) {
  const pct = total > 0 ? (fixed / total) * 100 : 0;
  return (
    <div className="flex flex-col gap-xs">
      <div className="flex items-baseline justify-between">
        <div className="flex items-baseline gap-xs">
          <span className={`font-headline-md text-${color}`}>{String(fixed).padStart(2, '0')}</span>
          <span className="text-outline text-sm">/</span>
          <span className="font-label-md text-on-surface">{total}</span>
        </div>
        <span className="font-label-sm text-outline uppercase tracking-tighter">{label}</span>
      </div>
      <div className="h-2 w-full bg-outline-variant/20 rounded-full overflow-hidden relative">
        <div className={`absolute inset-0 bg-${color}/20 blur-xs`} />
        <div className={`h-full bg-${color} rounded-full relative z-10 shadow-[0_0_8px_var(--glow-primary-light)]`} style={{ width: `${pct}%` }} />
      </div>
      <span className="font-label-sm text-outline mt-xs">Fixed/Total</span>
    </div>
  );
}

function StatusCount({ label, count, color }: { label: string; count: number; color: string }) {
  return (
    <div className="flex flex-col items-center gap-xs">
      <span className={`font-headline-md ${color}`}>{count}</span>
      <span className="font-label-sm text-outline uppercase tracking-tighter text-center">{label}</span>
    </div>
  );
}

function FormatLegend({
  label,
  stats,
  color,
}: {
  label: string;
  stats?: DraftStats;
  color: string;
}) {
  return (
    <div className="flex flex-col gap-0.5">
      <div className="flex items-center gap-xs">
        <span className={`w-2 h-2 rounded-full ${color}`} />
        <span className="text-[10px] text-on-surface uppercase tracking-widest">
          {label} ({formatStat(stats?.totalGames)})
        </span>
      </div>
      <span className="pl-3 text-[10px] text-outline">
        {stats ? `${formatStat(stats.gamesCompleted)} completed` : '-'}
      </span>
    </div>
  );
}

function DonutChart({ counts }: { counts: DraftCounts | null }) {
  const segments = counts
    ? [
        { value: counts.pyramid?.totalGames ?? 0, color: 'var(--color-primary)' },
        { value: counts.classic?.totalGames ?? 0, color: 'var(--color-secondary)' },
        { value: counts.burn?.totalGames ?? 0, color: 'var(--color-tertiary)' },
      ]
    : [];

  const total = segments.reduce((sum, segment) => sum + segment.value, 0);

  return (
    <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
      <circle cx="18" cy="18" fill="transparent" r="15.915" stroke="var(--color-surface-container-highest)" strokeWidth="4" />
      {total > 0 &&
        (() => {
          let offset = 0;
          return segments.map((segment, index) => {
            const pct = (segment.value / total) * 100;
            const dash = `${pct} ${100 - pct}`;
            const dashOffset = -offset;
            offset += pct;
            return (
              <circle
                key={index}
                cx="18"
                cy="18"
                fill="transparent"
                r="15.915"
                stroke={segment.color}
                strokeDasharray={dash}
                strokeDashoffset={dashOffset}
                strokeWidth="4"
              />
            );
          });
        })()}
    </svg>
  );
}
