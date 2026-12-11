import { isLobbyFull, type ActiveLobby } from '../model/activeLobbyTypes';
import { formatRelativeTime } from '../model/activeLobbyFilters';
import { DraftTypeBadge, VisibilityBadge } from './LobbyBadges';
import { JoinLobbyButton } from './JoinLobbyButton';

interface ActiveLobbyCardProps {
  lobby: ActiveLobby;
  /** Load time, used to render "4m ago" labels consistently across cards. */
  now: number;
  onJoin: (lobby: ActiveLobby) => void;
}

/** Mobile (<lg) presentation of a single active lobby. */
export function ActiveLobbyCard({ lobby, now, onJoin }: ActiveLobbyCardProps) {
  const full = isLobbyFull(lobby);

  return (
    <article className="bg-surface-container-low/90 backdrop-blur-xl rounded-xl p-sm border border-outline-variant/40 hover:border-primary/60 transition-all shadow-[0_8px_20px_-8px_rgba(213,186,255,0.12)]">
      <div className="flex items-start justify-between gap-base mb-base">
        <div className="min-w-0">
          <h3 className="font-body-md text-body-md font-semibold text-on-surface truncate">
            {lobby.cubeName}
          </h3>
          <span className="font-label-sm text-label-sm text-on-surface-variant/70">
            #{lobby.lobbyCode}
          </span>
        </div>
        <div className="flex items-center gap-xs shrink-0">
          {lobby.visibility === 'private' && (
            <VisibilityBadge visibility={lobby.visibility} />
          )}
          <DraftTypeBadge draftType={lobby.draftType} />
        </div>
      </div>

      <div className="flex items-center justify-between gap-base text-on-surface-variant font-label-sm text-label-sm mb-sm">
        <div className="flex items-center gap-base truncate">
          <span className="truncate">by {lobby.creatorName}</span>
          <span className="text-outline">•</span>
          <span className="shrink-0">{formatRelativeTime(lobby.createdAt, now)}</span>
        </div>
        <span
          className={`shrink-0 font-medium ${full ? 'text-error' : 'text-on-surface'}`}
        >
          {lobby.playerCount}/{lobby.maxPlayers} Players
        </span>
      </div>

      <div className="flex items-center justify-end gap-base">
        <JoinLobbyButton lobby={lobby} onJoin={onJoin} />
      </div>
    </article>
  );
}
