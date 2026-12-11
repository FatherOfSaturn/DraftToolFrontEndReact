import { useState } from 'react';

interface JoinLobbyPromptProps {
  prefillName?: string;
  /** True after a 403 from a private lobby; reveals the passkey field. */
  requiresPasskey?: boolean;
  error?: string | null;
  submitting?: boolean;
  disabled?: boolean;
  onSubmit: (input: { displayName: string; passkey?: string }) => void;
  onCancel: () => void;
}

/** Shared join dialog for setup-page invite links. */
export function JoinLobbyPrompt({
  prefillName = '',
  requiresPasskey = false,
  error,
  submitting = false,
  disabled = false,
  onSubmit,
  onCancel,
}: JoinLobbyPromptProps) {
  const [name, setName] = useState(prefillName);
  const [passkey, setPasskey] = useState('');
  const [showPasskey, setShowPasskey] = useState(false);

  const canSubmit =
    name.trim().length > 0 &&
    (!requiresPasskey || passkey.trim().length > 0) &&
    !disabled &&
    !submitting;

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!canSubmit) return;
    onSubmit({
      displayName: name.trim(),
      passkey: passkey.trim() || undefined,
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <form
        onSubmit={handleSubmit}
        className="bg-surface-container rounded-xl p-lg shadow-xl w-full max-w-sm mx-4"
      >
        <h3 className="font-headline-md text-headline-md text-on-surface mb-sm">Join Lobby</h3>
        <p className="font-body-md text-on-surface-variant mb-md">
          {requiresPasskey
            ? 'This lobby is private. Enter the passkey from the host along with your display name.'
            : 'Enter your name to join the draft lobby.'}
        </p>

        <label className="block font-label-sm text-label-sm text-outline mb-1" htmlFor="join-display-name">
          DISPLAY NAME
        </label>
        <input
          id="join-display-name"
          className="w-full bg-surface-container-lowest border border-outline-variant/40 rounded-lg px-4 py-3 text-on-surface focus:outline-none input-glow transition-all font-label-md mb-md"
          placeholder="Your name"
          type="text"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={50}
          autoFocus={!prefillName}
        />

        {requiresPasskey && (
          <div className="mb-md">
            <label className="block font-label-sm text-label-sm text-outline mb-1" htmlFor="join-passkey">
              PASSKEY
            </label>
            <div className="relative">
              <input
                id="join-passkey"
                className="w-full bg-surface-container-lowest border border-outline-variant/40 rounded-lg px-4 py-3 pr-12 text-on-surface focus:outline-none input-glow transition-all font-label-md"
                placeholder="Private lobby passkey"
                type={showPasskey ? 'text' : 'password'}
                value={passkey}
                onChange={(event) => setPasskey(event.target.value)}
                maxLength={64}
                autoComplete="off"
                autoFocus={!!prefillName}
              />
              <button
                type="button"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-outline hover:text-on-surface p-1"
                onClick={() => setShowPasskey((visible) => !visible)}
                aria-label={showPasskey ? 'Hide passkey' : 'Show passkey'}
              >
                <span className="material-symbols-outlined text-[20px]">
                  {showPasskey ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
          </div>
        )}

        {error && <p className="mb-md text-sm text-error">{error}</p>}

        <div className="flex gap-sm">
          <button
            className="flex-1 bg-primary hover:bg-primary-container text-on-primary py-md rounded-xl font-label-md transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            type="submit"
            disabled={!canSubmit}
          >
            {submitting && <span className="material-symbols-outlined animate-spin text-[18px]">sync</span>}
            {submitting ? 'Joining…' : 'Join'}
          </button>
          <button
            className="flex-1 border border-outline/30 text-outline hover:text-on-surface py-md rounded-xl font-label-md transition-all active:scale-95"
            type="button"
            onClick={onCancel}
            disabled={submitting}
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
