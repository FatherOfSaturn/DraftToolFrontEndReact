import { useEffect, useState } from 'react';
import { Footer } from '../../../shared/components/layout/Footer';
import { Header } from '../../../shared/components/layout/Header';
import { useAuth } from '../../auth/AuthContext';
import type { DonorSummary } from '../model/donationTypes';
import { donationsApi } from '../api/donationsApi';

/**
 * Success page at /donate/thanks — Stripe redirects here with
 * ?session_id=... after a completed Hosted Checkout.
 *
 * The webhook can land a moment after the redirect, so the copy never
 * claims the donation has been recorded; the lifetime total appears once
 * the backend reports it.
 */
export function DonationThanksPage() {
  const { account } = useAuth();
  const isLoggedIn = account != null;
  const [summary, setSummary] = useState<DonorSummary | null>(null);

  useEffect(() => {
    if (!isLoggedIn) return;
    // The webhook may lag the redirect slightly, so give it a moment.
    const timer = setTimeout(async () => {
      try {
        const next = await donationsApi.getDonorSummary();
        setSummary(next);
      } catch {
        // Leave the summary hidden; the "may take a minute" note covers it.
      }
    }, 2500);
    return () => clearTimeout(timer);
  }, [isLoggedIn]);

  return (
    <div className="font-body-md text-body-md bg-surface-dim min-h-screen">
      <Header />
      <main className="pt-16 py-xl px-margin-mobile md:px-margin-desktop bg-surface-dim">
        <div className="max-w-4xl mx-auto glass-panel rounded-[2rem] p-xl text-center relative overflow-hidden glow-purple">
          <div className="relative z-10">
            <span className="material-symbols-outlined text-tertiary text-5xl mb-md">volunteer_activism</span>
            <h1 className="font-display text-headline-lg text-on-surface mb-md">Thank you!</h1>
            <p className="font-body-md text-on-surface-variant mb-md">
              Your payment is being processed. A receipt will be emailed to you by Stripe.
            </p>
            {summary?.donor && (
              <p className="font-body-lg text-on-surface">
                Lifetime donations: ${(summary.lifetimeCents / 100).toFixed(2)}
              </p>
            )}
            {isLoggedIn && !summary?.donor && (
              <p className="font-body-sm text-on-surface-variant">
                It may take a minute for your total to appear.
              </p>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
