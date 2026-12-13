import { renderHook, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { LobbyInfo } from '../model/lobbyTypes';

const { accountState } = vi.hoisted(() => ({
  accountState: {
    account: null as null | { accountID: string; displayName: string; email: string },
    isLoading: false,
  },
}));

const lobbyApi = vi.hoisted(() => ({
  joinLobby: vi.fn(),
  pollLobby: vi.fn(),
  leaveLobby: vi.fn(),
}));

vi.mock('../../auth/AuthContext', () => ({
  useAuth: () => ({ account: accountState.account, isLoading: accountState.isLoading }),
}));

vi.mock('../../../shared/components/Toast', () => ({
  useToast: () => ({ showToast: vi.fn() }),
}));

vi.mock('../api/lobbyApi', () => ({ lobbyApi }));

vi.mock('./useLobbyConnection', () => ({
  useLobbyConnection: () => ({
    lobby: null,
    hostSlotIndex: null,
    onlineSlots: null,
    mode: 'connecting',
    error: null,
    loading: false,
  }),
}));

vi.mock('./useLobbyLeaveGuard', () => ({
  useLobbyLeaveGuard: () => ({ markLeft: vi.fn() }),
}));

import { useLobbyRoom } from './useLobbyRoom';

const lobby = (overrides: Partial<LobbyInfo> = {}): LobbyInfo => ({
  lobbyCode: 'ABCD2345',
  draftType: 'classic',
  config: {},
  hostAccountID: 'host',
  creatorDisplayName: 'Host',
  players: [
    { accountID: 'host', displayName: 'Host', slotIndex: 0, lastPollAt: '2026-01-01T00:00:00Z' },
  ],
  minPlayers: 2,
  maxPlayers: 8,
  gameID: null,
  privateLobby: false,
  status: 'waiting',
  createdAt: '2026-01-01T00:00:00Z',
  hostAloneSince: null,
  ...overrides,
});

function renderRoom(search = '?lobby=ABCD2345') {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={[`/draft-setup${search}`]}>{children}</MemoryRouter>
  );
  return renderHook(() => useLobbyRoom({ onEnterDraft: vi.fn() }), { wrapper });
}

// The preflight fetch and the auto-join decision are separate effects. Ignoring
// an update a few milliseconds later is never correct in these tests, so an
// explicit timeout keeps them honest without repeating the previous mistake.
const WAIT = { timeout: 2000 };

describe('useLobbyRoom invite preflight', () => {
  beforeEach(() => {
    accountState.account = null;
    accountState.isLoading = false;
    lobbyApi.joinLobby.mockReset();
    lobbyApi.pollLobby.mockReset();
    lobbyApi.leaveLobby.mockReset();
    sessionStorage.clear();
  });

  it('asks for the passkey on the first prompt for a private lobby', async () => {
    lobbyApi.pollLobby.mockResolvedValue(lobby({ privateLobby: true }));

    const { result } = renderRoom();

    await waitFor(() => expect(result.current.joinPrompt).not.toBeNull(), WAIT);
    expect(result.current.joinPrompt?.requiresPasskey).toBe(true);
    expect(lobbyApi.joinLobby).not.toHaveBeenCalled();
  });

  it('asks only for a name in a public lobby', async () => {
    lobbyApi.pollLobby.mockResolvedValue(lobby());

    const { result } = renderRoom();

    await waitFor(() => expect(result.current.joinPrompt).not.toBeNull(), WAIT);
    expect(result.current.joinPrompt?.requiresPasskey).toBe(false);
  });

  it('blocks a full lobby without prompting', async () => {
    lobbyApi.pollLobby.mockResolvedValue(lobby({ maxPlayers: 1 }));

    const { result } = renderRoom();

    await waitFor(() => expect(result.current.inviteBlocked).toBe(true), WAIT);
    expect(result.current.inviteError).toBe('This lobby is now full.');
    expect(result.current.joinPrompt).toBeNull();
  });

  it('blocks a deleted lobby', async () => {
    const { ApiError } = await import('../../../shared/api/httpClient');
    lobbyApi.pollLobby.mockRejectedValue(new ApiError(404, 'GET', '/lobby/ABCD2345', ''));

    const { result } = renderRoom();

    await waitFor(() => expect(result.current.inviteBlocked).toBe(true), WAIT);
    expect(result.current.inviteError).toBe('That lobby no longer exists.');
  });

  it('still prompts when the preflight lookup fails for an unknown reason', async () => {
    lobbyApi.pollLobby.mockRejectedValue(new Error('Tokenless polling unsupported'));

    const { result } = renderRoom();

    await waitFor(() => expect(result.current.joinPrompt).not.toBeNull(), WAIT);
    expect(result.current.joinPrompt?.requiresPasskey).toBe(false);
  });

  it('returns to setup when the prompt is cancelled', async () => {
    lobbyApi.pollLobby.mockResolvedValue(lobby());

    const { result } = renderRoom();

    await waitFor(() => expect(result.current.joinPrompt).not.toBeNull(), WAIT);
    result.current.cancelJoinPrompt();

    // Cancelling returns to the plain setup form and does not re-offer the
    // invite prompt.
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(result.current.joinPrompt).toBeNull();
    expect(result.current.inviteBlocked).toBe(false);
  });

  it('prompts instead of joining while the account is still loading', async () => {
    accountState.isLoading = true;
    lobbyApi.pollLobby.mockResolvedValue(lobby());

    const { result } = renderRoom();

    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(lobbyApi.joinLobby).not.toHaveBeenCalled();
    expect(result.current.joinPrompt).toBeNull();
  });

  it('auto-joins a signed-in user from the invite link', async () => {
    accountState.account = { accountID: 'acc-1', displayName: 'Alice', email: 'a@example.com' };
    lobbyApi.pollLobby.mockResolvedValue(lobby());
    lobbyApi.joinLobby.mockResolvedValue({
      lobby: lobby({
        players: [
          { accountID: 'host', displayName: 'Host', slotIndex: 0, lastPollAt: '2026-01-01T00:00:00Z' },
          { accountID: 'acc-1', displayName: 'Alice', slotIndex: 1, lastPollAt: '2026-01-01T00:00:00Z' },
        ],
      }),
      playerToken: 'token-1',
    });

    const { result } = renderRoom();

    await waitFor(() => expect(result.current.inLobby).toBe(true), WAIT);
    expect(lobbyApi.joinLobby).toHaveBeenCalledWith('ABCD2345', {
      accountID: 'acc-1',
      displayName: 'Alice',
      passkey: undefined,
    });
    expect(result.current.joinPrompt).toBeNull();
  });

  it('re-opens the prompt with the passkey when a private join is refused', async () => {
    const { ApiError } = await import('../../../shared/api/httpClient');
    accountState.account = { accountID: 'acc-1', displayName: 'Alice', email: 'a@example.com' };
    lobbyApi.pollLobby.mockRejectedValue(new Error('Lookup unavailable'));
    lobbyApi.joinLobby.mockRejectedValue(
      new ApiError(403, 'POST', '/lobby/ABCD2345/join', '{"message":"Invalid passkey for private lobby"}')
    );

    const { result } = renderRoom();

    await waitFor(() => expect(result.current.joinPrompt?.requiresPasskey).toBe(true), WAIT);
    expect(result.current.joinPrompt?.error).toMatch(/passkey/i);
  });
});
