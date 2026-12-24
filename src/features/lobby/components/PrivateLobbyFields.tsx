import { useState } from 'react';

interface PrivateLobbyFieldsProps {
  enabled: boolean;
  passkey: string;
  onEnabledChange: (enabled: boolean) => void;
  onPasskeyChange: (passkey: string) => void;
  error?: string | null;
  disabled?: boolean;
}

/** Toggle + passkey input shared by the create-lobby cards. */
export function PrivateLobbyFields({
  enabled,
  passkey,
  onEnabledChange,
  onPasskeyChange,
  error,
  disabled = false,
}: PrivateLobbyFieldsProps) {
  const [showPasskey, setShowPasskey] = useState(false);

  return (
    <div className="rounded-lg border border-outline-variant/30 bg-surface-container-lowest/60 p-sm">
      <label className="flex items-center justify-between gap-sm cursor-pointer">
        <span className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[20px] text-tertiary">lock</span>
          <span>
            <span className="block font-label-md text-label-md text-on-surface">Private lobby</span>
            <span className="block font-body-sm text-on-surface-variant">
              Only players with the passkey can join.
            </span>
          </span>
        </span>
        <input
          className="h-5 w-5 accent-primary"
          type="checkbox"
          checked={enabled}
          onChange={(event) => onEnabledChange(event.target.checked)}
          disabled={disabled}
        />
      </label>

      {enabled && (
        <div className="mt-sm">
          <label className="block font-label-sm text-label-sm text-outline mb-1" htmlFor="new-lobby-passkey">
            PASSKEY
          </label>
          <div className="relative">
            <input
              id="new-lobby-passkey"
              className={`w-full bg-surface-container-lowest border rounded-lg px-4 py-3 pr-12 text-on-surface focus:outline-hidden input-glow transition-all font-label-md ${
                error ? 'border-error' : 'border-outline-variant/40'
              }`}
              placeholder="Share this with your players"
              type={showPasskey ? 'text' : 'password'}
              value={passkey}
              onChange={(event) => onPasskeyChange(event.target.value)}
              maxLength={64}
              autoComplete="off"
              disabled={disabled}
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
          {error && <p className="mt-1 text-sm text-error">{error}</p>}
        </div>
      )}
    </div>
  );
}
