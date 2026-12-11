import { describe, expect, it } from 'vitest';
import { mockLobbyApi } from './mockLobbyApi';

function pyramidLobbyRequest(hostAccountID: string, hostDisplayName: string) {
  return {
    draftType: 'pyramid' as const,
    config: { cubeID: 'mock-cube' },
    hostAccountID,
    hostDisplayName,
  };
}

describe('mockLobbyApi.joinLobby', () => {
  it('rejects a second join from the same account', async () => {
    const created = await mockLobbyApi.createLobby(pyramidLobbyRequest('acc-host', 'Host'));
    await expect(
      mockLobbyApi.joinLobby(created.lobby.lobbyCode, { accountID: 'acc-host', displayName: 'Host 2' })
    ).rejects.toThrow('Already in lobby');
  });

  it('rejects a duplicate name (case-insensitive, trimmed)', async () => {
    const created = await mockLobbyApi.createLobby(pyramidLobbyRequest('acc-host', 'Alice'));
    await expect(
      mockLobbyApi.joinLobby(created.lobby.lobbyCode, { accountID: 'acc-guest', displayName: 'alice ' })
    ).rejects.toThrow('That name is already taken in this lobby');
  });

  it('allows a fresh name to join', async () => {
    const created = await mockLobbyApi.createLobby(pyramidLobbyRequest('acc-host', 'Alice'));
    const result = await mockLobbyApi.joinLobby(created.lobby.lobbyCode, { accountID: 'acc-guest', displayName: 'Bob' });
    expect(result.lobby.players.map((p) => p.displayName)).toEqual(['Alice', 'Bob']);
  });

  it('rejects a join when the lobby is full', async () => {
    const created = await mockLobbyApi.createLobby(pyramidLobbyRequest('acc-host', 'Host'));
    await mockLobbyApi.joinLobby(created.lobby.lobbyCode, { accountID: 'acc-bob', displayName: 'Bob' });
    await expect(
      mockLobbyApi.joinLobby(created.lobby.lobbyCode, { accountID: 'acc-carol', displayName: 'Carol' })
    ).rejects.toThrow('Lobby is full');
  });

  it('is pollable without a token (used by the rejoin pre-check)', async () => {
    const created = await mockLobbyApi.createLobby(pyramidLobbyRequest('acc-host', 'Host'));
    await mockLobbyApi.joinLobby(created.lobby.lobbyCode, { accountID: 'acc-guest', displayName: 'Guest' });
    const polled = await mockLobbyApi.pollLobby(created.lobby.lobbyCode);
    expect(polled.players).toHaveLength(2);
  });

  it('returns the caller\'s own playerToken from createLobby', async () => {
    const created = await mockLobbyApi.createLobby(pyramidLobbyRequest('acc-host', 'Host'));
    expect(created.playerToken).toBeTruthy();
    expect(created.lobby.players[0].playerToken).toBe(created.playerToken);
  });

  it('creates a guest-hosted lobby without an account ID and still deletes it on host leave', async () => {
    const created = await mockLobbyApi.createLobby({
      draftType: 'pyramid',
      config: { cubeID: 'mock-cube' },
      hostDisplayName: 'Guest Host',
    });
    expect(created.lobby.hostAccountID).toMatch(/^guest-/);
    expect(created.lobby.players[0].accountID).toBe(created.lobby.hostAccountID);

    await mockLobbyApi.leaveLobby(created.lobby.lobbyCode, created.playerToken);
    await expect(mockLobbyApi.pollLobby(created.lobby.lobbyCode)).rejects.toThrow('Lobby not found');
  });
});

describe('mockLobbyApi private lobbies', () => {
  it('requires the passkey and accepts it on join', async () => {
    const created = await mockLobbyApi.createLobby({
      ...pyramidLobbyRequest('acc-host', 'Host'),
      privateLobby: true,
      passkey: 'friends-only',
    });

    await expect(
      mockLobbyApi.joinLobby(created.lobby.lobbyCode, {
        accountID: 'acc-guest',
        displayName: 'Guest',
      })
    ).rejects.toThrow('Invalid passkey');

    const joined = await mockLobbyApi.joinLobby(created.lobby.lobbyCode, {
      accountID: 'acc-guest',
      displayName: 'Guest',
      passkey: 'friends-only',
    });
    expect(joined.lobby.players).toHaveLength(2);
  });

  it('deletes the lobby when the host leaves', async () => {
    const created = await mockLobbyApi.createLobby(pyramidLobbyRequest('acc-host', 'Host'));
    await mockLobbyApi.joinLobby(created.lobby.lobbyCode, {
      accountID: 'acc-guest',
      displayName: 'Guest',
    });

    await mockLobbyApi.leaveLobby(created.lobby.lobbyCode, created.playerToken);

    await expect(mockLobbyApi.pollLobby(created.lobby.lobbyCode)).rejects.toThrow(
      'Lobby not found'
    );
  });
});

describe('mockLobbyApi directory', () => {
  it('lists waiting lobbies with cube names and hides started/full details', async () => {
    const created = await mockLobbyApi.createLobby({
      ...pyramidLobbyRequest('acc-directory-host', 'Directory Host'),
      config: { cubeID: 'directory-cube', cubeName: 'Directory Cube' },
    });
    const rows = await mockLobbyApi.listLobbies();
    const row = rows.find((lobby) => lobby.lobbyCode === created.lobby.lobbyCode);

    expect(row?.cubeName).toBe('Directory Cube');
    expect(row?.creatorDisplayName).toBe('Directory Host');
    expect(row?.vacantSlots).toBe(1);
  });
});

describe('mockLobbyApi.kickPlayer', () => {
  it('removes the targeted player by slot index and marks the host alone', async () => {
    const created = await mockLobbyApi.createLobby(pyramidLobbyRequest('acc-host', 'Host'));
    const join = await mockLobbyApi.joinLobby(created.lobby.lobbyCode, { accountID: 'acc-guest', displayName: 'Guest' });
    const hostToken = created.playerToken;
    const guestSlotIndex = join.lobby.players.find((p) => p.slotIndex !== 0)!.slotIndex;

    const result = await mockLobbyApi.kickPlayer(created.lobby.lobbyCode, hostToken, guestSlotIndex);

    expect(result.players.map((p) => p.playerToken)).toEqual([hostToken]);
    expect(result.hostAloneSince).not.toBeNull();
  });

  it('refuses to kick when the caller is not the host', async () => {
    const created = await mockLobbyApi.createLobby(pyramidLobbyRequest('acc-host', 'Host'));
    const join = await mockLobbyApi.joinLobby(created.lobby.lobbyCode, { accountID: 'acc-guest', displayName: 'Guest' });
    await expect(
      mockLobbyApi.kickPlayer(created.lobby.lobbyCode, join.playerToken, 0)
    ).rejects.toThrow('Only the host can kick players');
  });

  it('refuses to kick the host', async () => {
    const created = await mockLobbyApi.createLobby(pyramidLobbyRequest('acc-host', 'Host'));
    await expect(
      mockLobbyApi.kickPlayer(created.lobby.lobbyCode, created.playerToken, 0)
    ).rejects.toThrow('Cannot kick the host');
  });

  it('rejects an unknown slot index', async () => {
    const created = await mockLobbyApi.createLobby(pyramidLobbyRequest('acc-host', 'Host'));
    await expect(
      mockLobbyApi.kickPlayer(created.lobby.lobbyCode, created.playerToken, 99)
    ).rejects.toThrow('Player not found');
  });
});
