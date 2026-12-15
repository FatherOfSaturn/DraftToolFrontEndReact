import { describe, beforeEach, it, expect, vi } from 'vitest';
import { donationsApi } from './donationsApi';

const { requestJsonMock } = vi.hoisted(() => ({
  requestJsonMock: vi.fn(),
}));

vi.mock('../../../shared/api/httpClient', () => ({
  requestJson: requestJsonMock,
}));

describe('donationsApi', () => {
  beforeEach(() => {
    requestJsonMock.mockReset();
  });

  describe('startCheckout', () => {
    it('POSTs the amount in cents to /donations/checkout and returns the URL', async () => {
      requestJsonMock.mockResolvedValue({ url: 'https://checkout.stripe.com/c/pay/cs_test' });

      const url = await donationsApi.startCheckout(500);

      expect(requestJsonMock).toHaveBeenCalledWith('/donations/checkout', {
        method: 'POST',
        body: JSON.stringify({ amountCents: 500 }),
      });
      expect(url).toBe('https://checkout.stripe.com/c/pay/cs_test');
    });

    it('propagates backend errors (400 invalid amount, 502 Stripe failure)', async () => {
      requestJsonMock.mockRejectedValue(new Error('POST /donations/checkout failed: 400'));
      await expect(donationsApi.startCheckout(0)).rejects.toThrow(/400/);
    });
  });

  describe('getDonorSummary', () => {
    it('GETs /donations/me and returns the parsed summary', async () => {
      requestJsonMock.mockResolvedValue({ donor: true, lifetimeCents: 1500, currency: 'usd' });

      const summary = await donationsApi.getDonorSummary();

      expect(requestJsonMock).toHaveBeenCalledWith('/donations/me');
      expect(summary).toEqual({ donor: true, lifetimeCents: 1500, currency: 'usd' });
    });
  });
});
