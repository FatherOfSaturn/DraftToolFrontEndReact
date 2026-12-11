import { isLobbyFull, type ActiveLobby } from '../model/activeLobbyTypes';

interface JoinLobbyButtonProps {
  lobby: ActiveLobby;
  onJoin: (lobby: ActiveLobby) => void;
}

/**
 * Shared Join/Full action for the desktop table and mobile cards. Join opens
 * the real join dialog; the page handles the REST join and navigation.
 */
export function JoinLobbyButton({ lobby, onJoin }: JoinLobbyButtonProps) {
  if (isLobbyFull(lobby)) {
    return (
      <button
        type="button"
        disabled
        className="px-4 py-1.5 rounded-lg bg-surface-container-highest text-on-surface-variant/50 font-label-sm text-label-sm font-semibold cursor-not-allowed border border-outline-variant/30"
      >
        Full
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => onJoin(lobby)}
      className="inline-flex items-center gap-1 px-4 py-1.5 rounded-lg bg-primary text-on-primary font-label-sm text-label-sm font-semibold hover:brightness-110 transition-all active:scale-95 shadow-[0_0_16px_var(--glow-primary)]"
    >
      {lobby.visibility === 'private' && (
        <span className="material-symbols-outlined text-[14px]">lock</span>
      )}
      Join
    </button>
  );
}
