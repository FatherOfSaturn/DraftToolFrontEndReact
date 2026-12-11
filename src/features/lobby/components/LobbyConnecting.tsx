import type { LobbyConnectionMode } from '../model/lobbyRealtimeTypes';

interface LobbyConnectingProps {
  lobbyCode: string | null;
  mode: LobbyConnectionMode;
  error?: string | null;
  onLeave: () => void;
}

const MODE_LABELS: Record<LobbyConnectionMode, string> = {
  connecting: 'Connecting to the lobby…',
  live: 'Loading the lobby…',
  polling: 'Loading the lobby…',
  closed: 'Restoring your lobby…',
};

/** Shown while a stored/just-joined session hydrates its first roster. */
export function LobbyConnecting({ lobbyCode, mode, error, onLeave }: LobbyConnectingProps) {
  return (
    <section className="max-w-[700px] mx-auto glass-panel rounded-xl p-lg text-center">
      <span className="material-symbols-outlined text-primary text-4xl animate-spin mb-sm">
        sync
      </span>
      <h2 className="font-headline-md text-headline-md text-on-surface mb-xs">
        {MODE_LABELS[mode] ?? 'Loading the lobby…'}
      </h2>
      {lobbyCode && (
        <p className="font-body-md text-body-md text-on-surface-variant">
          Lobby <span className="font-label-md text-primary">{lobbyCode}</span>
        </p>
      )}
      <p className="font-body-sm text-body-sm text-on-surface-variant mt-sm">
        If this takes too long, leave and join the invite link again.
      </p>
      {error && <p className="mt-sm text-sm text-error">{error}</p>}
      <button
        type="button"
        onClick={onLeave}
        className="mt-md inline-flex items-center gap-base px-4 py-2 rounded-lg border border-outline/30 text-outline hover:text-error hover:border-error/50 font-label-sm text-label-sm transition-all active:scale-95"
      >
        <span className="material-symbols-outlined text-[16px]">logout</span>
        Leave lobby
      </button>
    </section>
  );
}
