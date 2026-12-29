import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Footer } from '../../../shared/components/layout/Footer';
import { Header } from '../../../shared/components/layout/Header';
import { useAuth } from '../../auth/AuthContext';
import { ApiError } from '../../../shared/api/httpClient';
import type { DonorSummary } from '../model/donationTypes';
import { donationsApi } from '../api/donationsApi';

type ConfirmPhase = 'pending' | 'confirmed' | 'delayed';

function formatUsd(cents: number): string {
  return (cents / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
}

/**
 * Success page at /donate/thanks - Stripe redirects here with
 * ?session_id=... only after a completed Hosted Checkout. Cancelling returns
 * to /donate and a declined card stays on Stripe's page, so arriving here
 * with a session_id means Stripe accepted the payment.
 *
 * The webhook can still land slightly after the redirect, so logged-in donors
 * get a bounded poll of /donations/me to confirm the donation was recorded.
 * There is no endpoint to query a Checkout Session's status, so a session_id
 * that is missing counts as "not confirmed" rather than a definite failure.
 */
export function DonationThanksPage() {
  const { account } = useAuth();
  const isLoggedIn = account != null;
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get('session_id');
  const [summary, setSummary] = useState<DonorSummary | null>(null);
  const [phase, setPhase] = useState<ConfirmPhase>('pending');

  useEffect(() => {
    if (!sessionId || !isLoggedIn) return;
    let cancelled = false;
    let attempt = 0;
    let timer: number | undefined;
    // Keep this gentle: the backend rate-limits /donations/me. Three checks
    // over ~17s is enough for a normal webhook delay, and a 429 stops early.
    const RETRY_DELAYS_MS = [2000, 5000, 10000];

    async function check() {
      try {
        const next = await donationsApi.getDonorSummary();
        if (cancelled) return;
        setSummary(next);
        if (next.donor) {
          setPhase('confirmed');
          return;
        }
      } catch (error) {
        if (cancelled) return;
        // Rate limited: stop hammering and show the delayed state instead.
        if (error instanceof ApiError && error.status === 429) {
          setPhase('delayed');
          return;
        }
        // Other transient errors: fall through to a bounded retry.
      }
      if (cancelled) return;
      if (attempt >= RETRY_DELAYS_MS.length - 1) {
        setPhase('delayed');
        return;
      }
      const delay = RETRY_DELAYS_MS[attempt + 1];
      attempt += 1;
      timer = window.setTimeout(check, delay);
    }

    setPhase('pending');
    setSummary(null);
    timer = window.setTimeout(check, RETRY_DELAYS_MS[0]);
    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };
  }, [sessionId, isLoggedIn]);

  return (
    <div className="font-body-md text-body-md bg-surface-dim min-h-screen">
      <Header />
      <main className="pt-16 py-xl px-margin-mobile md:px-margin-desktop bg-surface-dim">
        <div className="max-w-4xl mx-auto glass-panel rounded-[2rem] p-xl text-center relative overflow-hidden glow-purple">
          <div className="relative z-10">
            {!sessionId ? (
              <>
                <span className="material-symbols-outlined text-error text-5xl mb-md">error</span>
                <h1 className="font-display text-headline-lg text-on-surface mb-md">Payment not confirmed</h1>
                <p className="font-body-md text-on-surface-variant mb-md">
                  We couldn't find a payment confirmation for this page. If you completed a payment,
                  check your email for a receipt from Stripe.
                </p>
                <Link
                  to="/donate"
                  className="inline-block mt-md px-xl py-md bg-tertiary text-on-tertiary font-headline-md rounded-xl hover:shadow-[0_0_30px_var(--glow-tertiary-soft)] transition-all"
                >
                  Back to donations
                </Link>
              </>
            ) : (
              <>
                <span className="material-symbols-outlined text-tertiary text-5xl mb-md">volunteer_activism</span>
                <h1 className="font-display text-headline-lg text-on-surface mb-md">Thank you!</h1>
                <p className="font-body-lg text-on-surface mb-md">Your payment was successful.</p>

                {isLoggedIn ? (
                  <>
                    {phase === 'pending' && (
                      <p className="font-body-md text-on-surface-variant mb-md">
                        Confirming your donation with our records…
                      </p>
                    )}
                    {phase === 'confirmed' && (
                      <p className="font-body-md text-secondary mb-md">
                        Your donation is confirmed and credited to your account.
                      </p>
                    )}
                    {phase === 'delayed' && (
                      <p className="font-body-md text-on-surface-variant mb-md">
                        It may take a minute for this donation to appear on your account.
                      </p>
                    )}
                    {summary?.donor && (
                      <p className="font-body-lg text-on-surface mb-md">
                        Lifetime donations: {formatUsd(summary.lifetimeCents)}
                      </p>
                    )}
                  </>
                ) : (
                  <p className="font-body-md text-on-surface-variant mb-md">
                    Your donation was made anonymously and isn't linked to an account.
                  </p>
                )}

                <p className="font-body-md text-on-surface-variant mb-md">
                  A receipt will be emailed to you by Stripe. You can safely close this tab or
                  continue browsing.
                </p>

                <div className="flex flex-wrap items-center justify-center gap-md">
                  <Link
                    to="/"
                    className="px-xl py-md bg-tertiary text-on-tertiary font-headline-md rounded-xl hover:shadow-[0_0_30px_var(--glow-tertiary-soft)] transition-all"
                  >
                    Back to home
                  </Link>
                  <Link
                    to="/donate"
                    className="px-xl py-md glass-panel text-primary font-headline-md rounded-xl hover:bg-surface-container-highest/30 transition-all"
                  >
                    Donate again
                  </Link>
                </div>
              </>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
