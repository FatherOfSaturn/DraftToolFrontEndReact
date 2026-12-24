import { useEffect, useRef, useState } from 'react';
import type { ActiveLobby } from '../model/activeLobbyTypes';
import { DraftTypeBadge } from './LobbyBadges';

interface JoinLobbyModalProps {
  lobby: ActiveLobby;
  defaultDisplayName?: string;
  isJoining?: boolean;
  error?: string | null;
  onClose: () => void;
  onJoin: (input: { displayName: string; passkey?: string }) => void;
}

/**
 * Real join confirmation for both public and private lobbies. Private lobbies
 * require the passkey; the page posts to `/lobby/{code}/join` and then routes
 * into the setup page's lobby view.
 */
export function JoinLobbyModal({
  lobby,
  defaultDisplayName = '',
  isJoining = false,
  error,
  onClose,
  onJoin,
}: JoinLobbyModalProps) {
  const isPrivate = lobby.visibility === 'private';
  const [displayName, setDisplayName] = useState(defaultDisplayName);
  const [passkey, setPasskey] = useState('');
  const [showPasskey, setShowPasskey] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const passkeyRef = useRef<HTMLInputElement>(null);
  const nameTouchedRef = useRef(false);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !isJoining) onClose();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, isJoining]);

  useEffect(() => {
    // The account can finish loading after the modal mounts; fill the name
    // only while the field is still untouched.
    if (!defaultDisplayName || nameTouchedRef.current) return;
    setDisplayName((current) => (current.trim() ? current : defaultDisplayName));
  }, [defaultDisplayName]);

  useEffect(() => {
    // Focus the name once when the dialog opens. Never move focus in response
    // to displayName changing, or every keystroke jumps to the passkey field.
    nameRef.current?.focus();
  }, []);

  const canJoin =
    displayName.trim().length > 0 && (!isPrivate || passkey.trim().length > 0) && !isJoining;

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!canJoin) return;
    onJoin({
      displayName: displayName.trim(),
      passkey: passkey.trim() || undefined,
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-surface-dim/80 backdrop-blur-md p-4"
      onClick={() => {
        if (!isJoining) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="join-lobby-modal-title"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(event) => event.stopPropagation()}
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
            className="p-1 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high/50 transition-colors disabled:opacity-40"
            onClick={onClose}
            disabled={isJoining}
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

          <div>
            <label
              className="block font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider mb-base"
              htmlFor="join-display-name"
            >
              Display Name
            </label>
            <input
              ref={nameRef}
              id="join-display-name"
              className="w-full bg-surface-container-lowest border border-outline-variant/40 rounded-lg px-4 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:outline-hidden focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all"
              placeholder="Your display name"
              type="text"
              value={displayName}
              onChange={(event) => {
                nameTouchedRef.current = true;
                setDisplayName(event.target.value);
              }}
              maxLength={50}
              autoComplete="nickname"
              disabled={isJoining}
            />
          </div>

          {isPrivate && (
            <div>
              <label
                className="block font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider mb-base"
                htmlFor="lobby-passkey"
              >
                Lobby Passkey
              </label>
              <div className="relative">
                <input
                  ref={passkeyRef}
                  id="lobby-passkey"
                  className="w-full bg-surface-container-lowest border border-outline-variant/40 rounded-lg pl-4 pr-10 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:outline-hidden focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all"
                  placeholder="Enter lobby passkey..."
                  type={showPasskey ? 'text' : 'password'}
                  value={passkey}
                  onChange={(event) => setPasskey(event.target.value)}
                  autoComplete="off"
                  maxLength={64}
                  disabled={isJoining}
                />
                <button
                  type="button"
                  aria-label={showPasskey ? 'Hide passkey' : 'Show passkey'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface transition-colors"
                  onClick={() => setShowPasskey((visible) => !visible)}
                >
                  <span className="material-symbols-outlined text-[20px]">
                    {showPasskey ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
            </div>
          )}

          {error && (
            <p className="text-sm text-error flex items-start gap-1.5" role="alert">
              <span className="material-symbols-outlined text-[18px] shrink-0">error</span>
              {error}
            </p>
          )}

          <div className="flex gap-sm">
            <button
              type="button"
              className="flex-1 px-4 py-2 rounded-lg border border-outline-variant/50 text-on-surface-variant font-label-md text-label-md hover:text-on-surface hover:bg-surface-container-high/50 transition-all active:scale-95 disabled:opacity-40"
              onClick={onClose}
              disabled={isJoining}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!canJoin}
              className="flex-1 px-5 py-2 rounded-lg bg-primary text-on-primary font-label-md text-label-md font-semibold hover:brightness-110 transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:brightness-100 disabled:active:scale-100 shadow-[0_0_16px_var(--glow-primary)] flex items-center justify-center gap-2"
            >
              {isJoining && (
                <span className="material-symbols-outlined animate-spin text-[18px]">sync</span>
              )}
              {isJoining ? 'Joining…' : 'Join Lobby'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
