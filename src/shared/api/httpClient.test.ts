import { afterEach, describe, expect, it, vi } from 'vitest';
import { requestJson } from './httpClient';
import { setSessionToken } from './sessionToken';

describe('httpClient Authorization header', () => {
  afterEach(() => {
    setSessionToken(null);
    vi.unstubAllGlobals();
  });

  it('attaches the Bearer token to donation GET and POST requests', async () => {
    setSessionToken('test-jwt');
    const fetchMock = vi.fn().mockImplementation(async () =>
      new Response(JSON.stringify({ donor: false, lifetimeCents: 0, currency: 'usd', url: 'https://x' }), {
        status: 200,
      })
    );
    vi.stubGlobal('fetch', fetchMock);

    await requestJson('/donations/me');
    await requestJson('/donations/checkout', {
      method: 'POST',
      body: JSON.stringify({ amountCents: 500 }),
    });

    for (const call of fetchMock.mock.calls) {
      const headers = call[1]?.headers as Headers;
      expect(headers.get('Authorization')).toBe('Bearer test-jwt');
    }
  });

  it('leaves out Authorization when there is no session token', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    await requestJson('/donations/checkout', {
      method: 'POST',
      body: JSON.stringify({ amountCents: 500 }),
    });

    const headers = fetchMock.mock.calls[0][1]?.headers as Headers;
    expect(headers.has('Authorization')).toBe(false);
  });
});
