import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

const { useAuthMock } = vi.hoisted(() => ({ useAuthMock: vi.fn() }));

vi.mock('../../auth/AuthContext', () => ({ useAuth: useAuthMock }));
vi.mock('../../../shared/components/Toast', () => ({
  useToast: () => ({ showToast: vi.fn() }),
}));
vi.mock('../api/accountApi', () => ({
  accountApi: { updateDisplayName: vi.fn() },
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
  afterEach(() => cleanup());

  it('shows a Donor badge for accounts that have donated', () => {
    renderProfile(true);
    expect(screen.getByText('Donor')).toBeInTheDocument();
  });

  it('hides the badge for null, false, or missing donor flags', () => {
    for (const value of [null, false, undefined]) {
      renderProfile(value);
      expect(screen.queryByText('Donor')).not.toBeInTheDocument();
      cleanup();
    }
  });
});
