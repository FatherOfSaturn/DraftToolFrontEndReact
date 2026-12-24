interface LobbyInviteStatusProps {
  error: string | null;
  onClose: () => void;
}

/**
 * Shown instead of the join prompt when a `?lobby=CODE` invite cannot be joined
 * because the lobby is missing, full, or already started. Keeps the player on
 * the setup page with the reason instead of asking for a name first.
 *
 * A failed lookup without a definitive reason is not shown here: the join
 * attempt still runs and its own error is surfaced, so a preflight quirk can
 * never block a working lobby.
 */
export function LobbyInviteStatus({ error, onClose }: LobbyInviteStatusProps) {
  if (!error) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs">
      <div className="bg-surface-container rounded-xl p-lg shadow-xl w-full max-w-md mx-4">
        <div className="flex items-center gap-sm mb-sm">
          <span className="material-symbols-outlined text-error">link_off</span>
          <h3 className="font-headline-md text-headline-md text-on-surface">
            Can't join this lobby
          </h3>
        </div>
        <p className="font-body-md text-on-surface-variant mb-md" role="alert">
          {error}
        </p>
        <button
          type="button"
          className="w-full bg-primary hover:bg-primary-container text-on-primary py-md rounded-xl font-label-md transition-all active:scale-95"
          onClick={onClose}
        >
          Back to setup
        </button>
      </div>
    </div>
  );
}
