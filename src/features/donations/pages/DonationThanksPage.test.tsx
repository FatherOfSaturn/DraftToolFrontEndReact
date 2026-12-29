import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ApiError } from '../../../shared/api/httpClient';

const { getDonorSummaryMock, useAuthMock } = vi.hoisted(() => ({
  getDonorSummaryMock: vi.fn(),
  useAuthMock: vi.fn(),
}));

vi.mock('../api/donationsApi', () => ({
  donationsApi: { getDonorSummary: getDonorSummaryMock },
}));

vi.mock('../../auth/AuthContext', () => ({
  useAuth: useAuthMock,
}));

vi.mock('../../../shared/components/layout/Header', () => ({ Header: () => null }));
vi.mock('../../../shared/components/layout/Footer', () => ({ Footer: () => null }));

import { DonationThanksPage } from './DonationThanksPage';

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <DonationThanksPage />
    </MemoryRouter>
  );
}

describe('DonationThanksPage', () => {
  beforeEach(() => {
    getDonorSummaryMock.mockReset();
    useAuthMock.mockReturnValue({ account: null });
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('shows a not-confirmed state when session_id is missing', () => {
    renderAt('/donate/thanks');
    expect(screen.getByText(/payment not confirmed/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /back to donations/i })).toHaveAttribute('href', '/donate');
    expect(getDonorSummaryMock).not.toHaveBeenCalled();
  });

  it('shows success and the navigate-away note for anonymous donors', () => {
    renderAt('/donate/thanks?session_id=cs_test');
    expect(screen.getByText(/your payment was successful/i)).toBeInTheDocument();
    expect(screen.getByText(/made anonymously/i)).toBeInTheDocument();
    expect(screen.getByText(/safely close this tab/i)).toBeInTheDocument();
    expect(screen.getByText(/receipt will be emailed/i)).toBeInTheDocument();
    expect(getDonorSummaryMock).not.toHaveBeenCalled();
  });

  it('confirms a logged-in donation once /donations/me reports the donor', async () => {
    vi.useFakeTimers();
    useAuthMock.mockReturnValue({ account: { accountID: 'a1', displayName: 'Ada', deckIDs: [], createdAt: '' } });
    getDonorSummaryMock.mockResolvedValue({ donor: true, lifetimeCents: 2500, currency: 'usd' });

    renderAt('/donate/thanks?session_id=cs_test');
    expect(screen.getByText(/your payment was successful/i)).toBeInTheDocument();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });

    expect(screen.getByText(/confirmed and credited to your account/i)).toBeInTheDocument();
    expect(screen.getByText(/lifetime donations: \$25\.00/i)).toBeInTheDocument();
    expect(screen.getByText(/safely close this tab/i)).toBeInTheDocument();
  });

  it('falls back to a delayed message if the donation never shows up in time', async () => {
    vi.useFakeTimers();
    useAuthMock.mockReturnValue({ account: { accountID: 'a1', displayName: 'Ada', deckIDs: [], createdAt: '' } });
    getDonorSummaryMock.mockResolvedValue({ donor: false, lifetimeCents: 0, currency: 'usd' });

    renderAt('/donate/thanks?session_id=cs_test');

    await act(async () => {
      await vi.advanceTimersByTimeAsync(40000);
    });

    expect(screen.getByText(/may take a minute/i)).toBeInTheDocument();
    expect(screen.getByText(/safely close this tab/i)).toBeInTheDocument();
    expect(getDonorSummaryMock).toHaveBeenCalledTimes(3);
  });

  it('stops polling immediately and shows the delayed state on a 429', async () => {
    vi.useFakeTimers();
    useAuthMock.mockReturnValue({ account: { accountID: 'a1', displayName: 'Ada', deckIDs: [], createdAt: '' } });
    getDonorSummaryMock.mockRejectedValue(new ApiError(429, 'GET', '/donations/me', '', 60));

    renderAt('/donate/thanks?session_id=cs_test');

    await act(async () => {
      await vi.advanceTimersByTimeAsync(60000);
    });

    expect(getDonorSummaryMock).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/may take a minute/i)).toBeInTheDocument();
    expect(screen.getByText(/your payment was successful/i)).toBeInTheDocument();
  });
});
