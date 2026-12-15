/**
 * Shared types for the Stripe donations feature.
 *
 * The frontend never handles Stripe keys — Hosted Checkout redirects the
 * browser to a URL the backend generates, and the webhook records the
 * donation server-side.
 */

/** Response of POST /donations/checkout — the Stripe Hosted Checkout URL. */
export interface CheckoutResponse {
  url: string;
}

/**
 * Response of GET /donations/me — the logged-in user's donation status.
 * `lifetimeCents` is an integer amount in the smallest currency unit.
 */
export interface DonorSummary {
  donor: boolean;
  lifetimeCents: number;
  currency: string;
}
