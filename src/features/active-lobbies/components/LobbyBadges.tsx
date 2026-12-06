import {
  DRAFT_TYPE_BADGE_CLASSES,
  DRAFT_TYPE_LABELS,
  type ActiveLobbyDraftType,
  type ActiveLobbyVisibility,
} from '../model/activeLobbyTypes';

export function DraftTypeBadge({ draftType }: { draftType: ActiveLobbyDraftType }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full border font-label-sm text-label-sm ${DRAFT_TYPE_BADGE_CLASSES[draftType]}`}
    >
      {DRAFT_TYPE_LABELS[draftType]}
    </span>
  );
}

export function VisibilityBadge({ visibility }: { visibility: ActiveLobbyVisibility }) {
  if (visibility === 'private') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-surface-container-highest/70 border border-outline-variant/40 text-on-surface-variant font-label-sm text-label-sm">
        <span className="material-symbols-outlined text-[14px] text-tertiary">lock</span>
        Private
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-on-surface-variant font-label-sm text-label-sm">
      <span className="material-symbols-outlined text-[16px] text-secondary">public</span>
      Public
    </span>
  );
}

interface PlayerCountMeterProps {
  playerCount: number;
  maxPlayers: number;
  /** Desktop rows show the progress bar; compact mobile cards show text only. */
  showBar?: boolean;
}

export function PlayerCountMeter({ playerCount, maxPlayers, showBar = true }: PlayerCountMeterProps) {
  const full = playerCount >= maxPlayers;
  const percent = maxPlayers > 0 ? Math.min(100, Math.round((playerCount / maxPlayers) * 100)) : 0;

  return (
    <div className="flex items-center gap-base font-label-md text-label-md">
      <span className={full ? 'text-error' : 'text-on-surface'}>
        {playerCount} / {maxPlayers}
      </span>
      {showBar && (
        <div className="w-16 h-1.5 bg-surface-container-highest rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full ${full ? 'bg-error' : 'bg-primary'}`}
            style={{ width: `${percent}%` }}
          />
        </div>
      )}
    </div>
  );
}
