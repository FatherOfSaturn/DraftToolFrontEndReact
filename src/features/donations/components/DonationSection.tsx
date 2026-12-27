import { useEffect, useMemo, useState } from 'react';
import { ApiError } from '../../../shared/api/httpClient';
import { donationsApi } from '../api/donationsApi';

/** Preset donation amounts, in cents. */
export const DONATION_PRESETS_CENTS = [300, 500, 1000, 2500];
/** UX-only limits mirroring the backend's min-cents / max-cents. The server enforces the real limits. */
export const DONATION_MIN_CENTS = 100;
export const DONATION_MAX_CENTS = 100000;

interface DonationSectionProps {
  isLoggedIn: boolean;
  /** Optional preset (in cents) to preselect, e.g. from the SupportPane tier links. */
  initialPresetCents?: number;
}

/**
 * Interactive donation form. POSTs the amount to the backend, which returns
 * a Stripe Hosted Checkout URL that the browser is redirected to. No Stripe
 * JS or keys are needed here.
 */
export function DonationSection({ isLoggedIn, initialPresetCents }: DonationSectionProps) {
  const [presetCents, setPresetCents] = useState(() =>
    initialPresetCents != null && DONATION_PRESETS_CENTS.includes(initialPresetCents)
      ? initialPresetCents
      : 500
  );
  const [custom, setCustom] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cents = useMemo(() => {
    if (!custom.trim()) return presetCents;
    const parsed = parseFloat(custom);
    return Number.isFinite(parsed) ? Math.round(parsed * 100) : NaN;
  }, [custom, presetCents]);

  const valid = (
    Number.isFinite(cents)
    && cents >= DONATION_MIN_CENTS
    && cents <= DONATION_MAX_CENTS
  );

  // If the user hits Back from Stripe, the page can be restored from the
  // Back/forward cache with loading=true — reset it so the button works.
  useEffect(() => {
    const reset = () => setLoading(false);
    window.addEventListener('pageshow', reset);
    return () => window.removeEventListener('pageshow', reset);
  }, []);

  async function donate() {
    if (!valid) return;
    setLoading(true);
    setError(null);
    try {
      // The httpClient attaches the session's Bearer token automatically,
      // which is how the backend knows who to credit the donation to.
      const url = await donationsApi.startCheckout(cents);
      window.location.assign(url);
    } catch (e) {
      if (e instanceof ApiError && e.status === 429) {
        setError(
          e.retryAfterSeconds && e.retryAfterSeconds > 0
            ? `Too many attempts. Please try again in ${e.retryAfterSeconds} seconds.`
            : 'Too many attempts. Please try again shortly.'
        );
      } else {
        setError('Something went wrong. Please try again.');
      }
      setLoading(false);
    }
  }

  return (
    <section className="py-xl px-margin-mobile md:px-margin-desktop bg-surface-dim">
      <div className="max-w-4xl mx-auto glass-panel rounded-[2rem] p-xl text-center relative overflow-hidden glow-purple">
        <div className="relative z-10">
          <span className="material-symbols-outlined text-tertiary text-5xl mb-md">auto_awesome</span>
          <h2 className="font-display text-headline-lg text-on-surface mb-md">Support the project</h2>
          <p className="font-body-md text-on-surface-variant mb-xl max-w-xl mx-auto">
            The site is a labor of love, kept alive through the generosity of the community.
            Your contributions directly fuel the development of new features and the servers
            that host the site.
          </p>

          <div role="group" aria-label="Donation amount" className="flex flex-wrap justify-center gap-sm mb-lg">
            {DONATION_PRESETS_CENTS.map((p) => {
              const selected = !custom.trim() && presetCents === p;
              return (
                <button
                  key={p}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => { setCustom(''); setPresetCents(p); }}
                  className={
                    selected
                      ? 'px-lg py-md rounded-xl bg-primary text-on-primary font-headline-md transition-all'
                      : 'px-lg py-md rounded-xl glass-panel border border-outline-variant/30 hover:border-primary/50 hover:bg-surface-container-highest/40 transition-all font-headline-md text-on-surface'
                  }
                >
                  ${p / 100}
                </button>
              );
            })}
            <input
              type="number"
              min="1"
              step="0.01"
              placeholder="Other"
              aria-label="Custom donation amount in dollars"
              value={custom}
              onChange={(e) => setCustom(e.target.value)}
              className="px-lg py-md rounded-xl bg-surface-container-low border border-outline-variant/30 focus:border-primary outline-hidden font-headline-md text-on-surface w-36"
            />
          </div>

          <p className="font-body-md text-on-surface-variant mb-lg">
            {isLoggedIn
              ? 'This donation will be credited to your account.'
              : "You're donating anonymously. Log in first if you'd like it credited to your account."}
          </p>

          <button
            type="button"
            disabled={!valid || loading}
            onClick={donate}
            className="px-xl py-md bg-tertiary text-on-tertiary font-headline-md rounded-xl hover:shadow-[0_0_30px_var(--glow-tertiary-soft)] transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-none"
          >
            {loading ? 'Redirecting to Stripe…' : 'Donate'}
          </button>
          {error && (
            <p role="alert" className="font-body-md text-error mt-md">
              {error}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
