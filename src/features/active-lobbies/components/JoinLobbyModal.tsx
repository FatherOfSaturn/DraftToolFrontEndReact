import { useEffect, useRef, useState } from 'react';
import type { ActiveLobby } from '../model/activeLobbyTypes';
import { DraftTypeBadge } from './LobbyBadges';

interface JoinLobbyModalProps {
  lobby: ActiveLobby;
  onClose: () => void;
  onJoin: (lobby: ActiveLobby) => void;
}

/**
 * Join confirmation for both public and private lobbies. Private lobbies ask
 * for the lobby password; nothing is submitted yet — the page shows a stub
 * toast until the join endpoint exists (see activeLobbiesApi.ts).
 */
export function JoinLobbyModal({ lobby, onClose, onJoin }: JoinLobbyModalProps) {
  const isPrivate = lobby.visibility === 'private';
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const passwordRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  useEffect(() => {
    if (isPrivate) passwordRef.current?.focus();
  }, [isPrivate]);

  const canJoin = !isPrivate || password.trim().length > 0;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canJoin) return;
    onJoin(lobby);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-surface-dim/80 backdrop-blur-md p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="join-lobby-modal-title"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-surface-container-low border border-outline-variant/40 rounded-xl shadow-[0_12px_32px_-8px_rgba(0,0,0,0.6)] overflow-hidden"
      >
        <div className="flex items-center justify-between px-md py-4 border-b border-outline-variant/30 bg-surface-container-lowest/60">
          <div className="flex items-center gap-sm">
            <span className="material-symbols-outlined text-tertiary text-[20px]">
              {isPrivate ? 'lock' : 'groups'}
            </span>
            <h2
              id="join-lobby-modal-title"
              className="font-headline-md text-headline-md text-on-surface"
            >
              {isPrivate ? 'Join Private Lobby' : 'Join Lobby'}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close modal"
            className="p-1 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high/50 transition-colors"
            onClick={onClose}
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <div className="p-md space-y-5">
          <div className="bg-surface-container-lowest/80 border border-outline-variant/30 rounded-lg p-sm flex items-center justify-between gap-sm">
            <div className="min-w-0">
              <div className="font-body-md text-body-md font-semibold text-on-surface truncate">
                {lobby.cubeName}{' '}
                <span className="font-label-sm text-label-sm text-on-surface-variant/70 font-normal">
                  (#{lobby.lobbyCode})
                </span>
              </div>
              <div className="font-label-md text-label-md text-on-surface-variant mt-xs truncate">
                by <span className="text-on-surface">{lobby.creatorName}</span>
              </div>
            </div>
            <div className="flex flex-col items-end gap-xs shrink-0">
              <DraftTypeBadge draftType={lobby.draftType} />
              <span className="font-label-sm text-label-sm text-on-surface-variant">
                {lobby.playerCount}/{lobby.maxPlayers} Players
              </span>
            </div>
          </div>

          {isPrivate && (
            <div>
              <label
                className="block font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider mb-base"
                htmlFor="lobby-password"
              >
                Lobby Password
              </label>
              <div className="relative">
                <input
                  ref={passwordRef}
                  id="lobby-password"
                  className="w-full bg-surface-container-lowest border border-outline-variant/40 rounded-lg pl-4 pr-10 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all"
                  placeholder="Enter ritual password..."
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="off"
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface transition-colors"
                  onClick={() => setShowPassword((v) => !v)}
                >
                  <span className="material-symbols-outlined text-[20px]">
                    {showPassword ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
            </div>
          )}

          <div className="flex gap-sm">
            <button
              type="button"
              className="flex-1 px-4 py-2 rounded-lg border border-outline-variant/50 text-on-surface-variant font-label-md text-label-md hover:text-on-surface hover:bg-surface-container-high/50 transition-all active:scale-95"
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!canJoin}
              className="flex-1 px-5 py-2 rounded-lg bg-primary text-on-primary font-label-md text-label-md font-semibold hover:brightness-110 transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:brightness-100 disabled:active:scale-100 shadow-[0_0_16px_var(--glow-primary)]"
            >
              Join Lobby
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
