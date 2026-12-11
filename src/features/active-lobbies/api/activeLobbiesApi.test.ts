import { describe, expect, it } from 'vitest';
import type { LobbySummary } from '../../lobby/model/lobbyTypes';
import { toActiveLobby } from './activeLobbiesApi';

const summary = (overrides: Partial<LobbySummary> = {}): LobbySummary => ({
  lobbyCode: 'ABCD2345',
  draftType: 'classic',
  creatorDisplayName: 'VoidWalker_99',
  privateLobby: false,
  currentPlayers: 6,
  minPlayers: 4,
  maxPlayers: 8,
  vacantSlots: 2,
  status: 'waiting',
  createdAt: '2026-01-01T12:00:00.000Z',
  cubeName: 'Innistrad Remastered',
  cubeID: 'innistrad',
  ...overrides,
});

describe('toActiveLobby', () => {
  it('maps the backend summary into the browser view model', () => {
    const lobby = toActiveLobby(summary());

    expect(lobby).toMatchObject({
      lobbyCode: 'ABCD2345',
      cubeName: 'Innistrad Remastered',
      creatorName: 'VoidWalker_99',
      draftType: 'classic',
      playerCount: 6,
      minPlayers: 4,
      maxPlayers: 8,
      vacantSlots: 2,
      visibility: 'public',
    });
  });

  it('marks private lobbies and falls back to the cube ID until the API sends a name', () => {
    const lobby = toActiveLobby(
      summary({ privateLobby: true, cubeName: null, cubeID: 'vintage-powered' })
    );

    expect(lobby.visibility).toBe('private');
    expect(lobby.cubeName).toBe('vintage-powered');
  });

  it('uses a neutral placeholder when neither cube name nor ID is available', () => {
    const lobby = toActiveLobby(summary({ cubeName: null, cubeID: null }));
    expect(lobby.cubeName).toBe('Unnamed Cube');
  });
});
