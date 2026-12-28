import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

const { useAuthMock, getDonorSummaryMock } = vi.hoisted(() => ({
  useAuthMock: vi.fn(),
  getDonorSummaryMock: vi.fn(),
}));

vi.mock('../../auth/AuthContext', () => ({ useAuth: useAuthMock }));
vi.mock('../../../shared/components/Toast', () => ({
  useToast: () => ({ showToast: vi.fn() }),
}));
vi.mock('../api/accountApi', () => ({
  accountApi: { updateDisplayName: vi.fn() },
}));
vi.mock('../../donations/api/donationsApi', () => ({
  donationsApi: { getDonorSummary: getDonorSummaryMock },
}));

import { AccountProfile } from './AccountProfile';

function account(overrides: Record<string, unknown> = {}) {
  return {
    accountID: 'a1',
    displayName: 'Ada',
    deckIDs: [],
    createdAt: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}

function renderProfile(donor: boolean | null | undefined) {
  useAuthMock.mockReturnValue({
    account: account({ donor }),
    refreshAccount: vi.fn(),
    logout: vi.fn(),
  });
  return render(
    <MemoryRouter>
      <AccountProfile />
    </MemoryRouter>
  );
}

describe('AccountProfile donor badge', () => {
  beforeEach(() => {
    getDonorSummaryMock.mockReset();
  });

  afterEach(() => cleanup());

  it('shows a Donor badge and lifetime total from /donations/me', async () => {
    getDonorSummaryMock.mockResolvedValue({ donor: true, lifetimeCents: 2500, currency: 'usd' });
    renderProfile(null);
    expect(await screen.findByText('Donor')).toBeInTheDocument();
    expect(screen.getByText('$25.00')).toBeInTheDocument();
  });

  it('hides the badge when /donations/me says the account is not a donor', async () => {
    getDonorSummaryMock.mockResolvedValue({ donor: false, lifetimeCents: 0, currency: 'usd' });
    renderProfile(true);
    await waitFor(() => expect(screen.queryByText('Donor')).not.toBeInTheDocument());
  });

  it('falls back to the account flag if /donations/me is unavailable', async () => {
    getDonorSummaryMock.mockRejectedValue(new Error('offline'));
    renderProfile(true);
    expect(await screen.findByText('Donor')).toBeInTheDocument();
  });
});
