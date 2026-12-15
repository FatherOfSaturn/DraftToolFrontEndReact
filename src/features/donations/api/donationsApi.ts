import { requestJson } from '../../../shared/api/httpClient';
import type { CheckoutResponse, DonorSummary } from '../model/donationTypes';

/**
 * API for the Stripe donations endpoints (see stripe-donations-backend.md).
 *
 * Auth: the shared httpClient automatically attaches the logged-in user's
 * Bearer token, so the backend can credit the donation to the account.
 * A logged-out visitor simply donates anonymously.
 */
export const donationsApi = {
  /**
   * Starts a Stripe Hosted Checkout session and returns the URL the browser
   * should navigate to. Backend errors: 400 invalid amount, 502 Stripe down.
   */
  startCheckout(amountCents: number): Promise<string> {
    return requestJson<CheckoutResponse>('/donations/checkout', {
      method: 'POST',
      body: JSON.stringify({ amountCents }),
    }).then((res) => res.url);
  },

  /** Fetches the logged-in user's donation status. Requires login. */
  getDonorSummary(): Promise<DonorSummary> {
    return requestJson<DonorSummary>('/donations/me');
  },
};
