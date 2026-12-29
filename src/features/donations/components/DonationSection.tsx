import { useEffect, useMemo, useState } from 'react';
import { ApiError } from '../../../shared/api/httpClient';
import { donationsApi } from '../api/donationsApi';

/** Preset donation amounts, in cents. */
export const DONATION_PRESETS_CENTS = [100, 500, 2500];
/** UX-only limits mirroring the backend's min-cents / max-cents. The server enforces the real limits. */
export const DONATION_MIN_CENTS = 100;
export const DONATION_MAX_CENTS = 100000;

/** Stripe's standard US card fee: 2.9% + $0.30. */
const STRIPE_FEE_RATE = 0.029;
const STRIPE_FEE_FIXED_CENTS = 30;

/**
 * Returns the gross amount (in cents) a donor must be charged so that, after
 * Stripe's fee is taken out, the intended donation is what's left over.
 * Example: 500 cents -> 545 cents (a 45 cent fee).
 */
export function grossUpForFees(amountCents: number): number {
  return Math.ceil((amountCents + STRIPE_FEE_FIXED_CENTS) / (1 - STRIPE_FEE_RATE));
}

function formatUsd(cents: number): string {
  return (cents / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
}

interface DonationSectionProps {
  isLoggedIn: boolean;
  /** Optional preset (in cents) to preselect, e.g. from the home page tier links. */
  initialPresetCents?: number;
}

/**
 * Interactive donation form. POSTs the amount to the backend, which returns
 * a Stripe Hosted Checkout URL that the browser is redirected to. No Stripe
 * JS or keys are needed here.
 */
export function DonationSection({ isLoggedIn, initialPresetCents }: DonationSectionProps) {
  const [presetCents, setPresetCents] = useState(() =>
    initialPresetCents != null
    && initialPresetCents >= DONATION_MIN_CENTS
    && initialPresetCents <= DONATION_MAX_CENTS
      ? initialPresetCents
      : 500
  );
  const [custom, setCustom] = useState('');
  const [coverFees, setCoverFees] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cents = useMemo(() => {
    if (!custom.trim()) return presetCents;
    const parsed = parseFloat(custom);
    return Number.isFinite(parsed) ? Math.round(parsed * 100) : NaN;
  }, [custom, presetCents]);

  const baseValid = (
    Number.isFinite(cents)
    && cents >= DONATION_MIN_CENTS
    && cents <= DONATION_MAX_CENTS
  );
  const feeCents = coverFees && baseValid ? grossUpForFees(cents) - cents : 0;
  const totalCents = baseValid ? cents + feeCents : NaN;
  const totalWithinMax = !Number.isFinite(totalCents) || totalCents <= DONATION_MAX_CENTS;
  const valid = baseValid && totalWithinMax;

  // If the user hits Back from Stripe, the page can be restored from the
  // Back/forward cache with loading=true - reset it so the button works.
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
      // The backend only accepts amountCents, so any fee cover is folded into
      // the amount sent to Stripe. The httpClient attaches the session's
      // Bearer token automatically, which is how the backend knows who to
      // credit the donation to.
      const url = await donationsApi.startCheckout(Math.round(totalCents));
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
            Your contributions directly fuel the development of new features, visualizations,
            and the servers that host the site (the main cost since I make the updates for fun).
            I do not paywall any features on the site and don't have plans to. I do not survive
            off this money, so do NOT feel any pressure to donate.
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

          <p className="font-body-md text-on-surface-variant mb-md">
            {isLoggedIn
              ? 'This donation will be credited to your account.'
              : "You're donating anonymously. Log in first if you'd like it credited to your account."}
          </p>

          <div className="flex flex-col items-center gap-1 mb-lg">
            <label className="inline-flex items-center gap-2 font-body-md text-on-surface cursor-pointer">
              <input
                type="checkbox"
                checked={coverFees}
                disabled={!baseValid}
                onChange={(e) => setCoverFees(e.target.checked)}
                className="accent-primary w-4 h-4"
              />
              {baseValid
                ? `Cover the processing fee (+${formatUsd(grossUpForFees(cents) - cents)})`
                : 'Cover the processing fee'}
            </label>
            {baseValid && (
              <p className="font-body-md text-on-surface-variant">
                You'll be charged{' '}
                <span className="font-bold text-on-surface">{formatUsd(totalCents)}</span>
                {coverFees && (
                  <span> ({formatUsd(cents)} donation + {formatUsd(feeCents)} fee)</span>
                )}
              </p>
            )}
            {baseValid && !totalWithinMax && (
              <p className="font-body-md text-error" role="alert">
                Including the fee, the total exceeds the {formatUsd(DONATION_MAX_CENTS)} maximum.
              </p>
            )}
          </div>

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
