import { describe, expect, it } from 'vitest';
import { ApiError } from '../../../shared/api/httpClient';
import type { LobbyInfo } from '../model/lobbyTypes';
import { lobbyPreflightIssue } from './lobbyPreflight';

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

describe('lobbyPreflightIssue', () => {
  it('allows a waiting lobby with space', () => {
    expect(lobbyPreflightIssue(lobby())).toBeNull();
  });

  it('blocks started lobbies', () => {
    expect(lobbyPreflightIssue(lobby({ status: 'started' }))).toBe('started');
  });

  it('blocks full lobbies', () => {
    expect(
      lobbyPreflightIssue(
        lobby({
          maxPlayers: 1,
          players: [
            { accountID: 'host', displayName: 'Host', slotIndex: 0, lastPollAt: '2026-01-01T00:00:00Z' },
          ],
        })
      )
    ).toBe('full');
  });
});

describe('ApiError passkey detection', () => {
  it('separates passkey 403s from generic 403s', () => {
    const passkey = new ApiError(403, 'POST', '/join', 'Invalid passkey for private lobby');
    const forbidden = new ApiError(403, 'POST', '/join', 'Forbidden');
    expect(passkey.message).toContain('passkey');
    expect(forbidden.message).not.toContain('passkey');
  });
});
