import { describe, expect, it } from 'vitest';
import {
  applyDirectoryEvent,
  parseDirectoryEvent,
  parseLobbyEvent,
  reconnectDelay,
} from './lobbyRealtime';
import type { LobbySummary } from './lobbyTypes';

const rawLobby = {
  lobbyCode: 'ABCD2345',
  draftType: 'classic',
  config: { cubeID: 'innistrad' },
  hostAccountID: 'acc-host',
  creatorDisplayName: 'Host',
  players: [
    {
      accountID: 'acc-host',
      displayName: 'Host',
      slotIndex: 0,
      lastPollAt: '2026-01-01T12:00:00Z',
    },
  ],
  minPlayers: 4,
  maxPlayers: 8,
  gameID: null,
  privateLobby: true,
  status: 'WAITING',
  createdAt: '2026-01-01T12:00:00Z',
  hostAloneSince: null,
};

describe('parseLobbyEvent', () => {
  it('normalizes lobby status and draft type from the wire', () => {
    const event = parseLobbyEvent({
      type: 'lobby.snapshot',
      lobbyCode: 'ABCD2345',
      revision: 3,
      hostSlotIndex: 0,
      onlineSlots: [0, '1', -1, 2.5],
      lobby: rawLobby,
      occurredAt: '2026-01-01T12:00:00Z',
    });

    expect(event).not.toBeNull();
    expect(event?.lobby?.status).toBe('waiting');
    expect(event?.lobby?.draftType).toBe('classic');
    expect(event?.lobby?.privateLobby).toBe(true);
    expect(event?.onlineSlots).toEqual([0, 1]);
    expect(event?.hostSlotIndex).toBe(0);
  });

  it('returns null for unknown message types', () => {
    expect(parseLobbyEvent({ type: 'lobby.unknown' })).toBeNull();
    expect(parseLobbyEvent('not-json')).toBeNull();
  });
});

describe('parseDirectoryEvent', () => {
  const summary: LobbySummary = {
    lobbyCode: 'ABCD2345',
    draftType: 'classic',
    creatorDisplayName: 'Host',
    privateLobby: false,
    currentPlayers: 3,
    minPlayers: 4,
    maxPlayers: 8,
    vacantSlots: 5,
    status: 'waiting',
    createdAt: '2026-01-01T12:00:00Z',
    cubeName: 'Innistrad',
    cubeID: 'innistrad',
  };

  it('parses a snapshot and replaces the directory', () => {
    const event = parseDirectoryEvent({
      type: 'lobby.directory.snapshot',
      revision: 1,
      lobbies: [summary],
      occurredAt: '2026-01-01T12:00:00Z',
    });

    expect(event?.lobbies).toHaveLength(1);
    const next = applyDirectoryEvent(new Map(), event!);
    expect(next.get('ABCD2345')?.cubeName).toBe('Innistrad');
  });

  it('upserts and removes individual entries', () => {
    const initial = new Map([[summary.lobbyCode, summary]]);
    const upsert = parseDirectoryEvent({
      type: 'lobby.directory.upsert',
      revision: 2,
      lobby: { ...summary, currentPlayers: 4, vacantSlots: 4 },
      occurredAt: '2026-01-01T12:00:01Z',
    });
    const afterUpsert = applyDirectoryEvent(initial, upsert!);
    expect(afterUpsert.get(summary.lobbyCode)?.currentPlayers).toBe(4);

    const removed = parseDirectoryEvent({
      type: 'lobby.directory.removed',
      revision: 3,
      lobbyCode: summary.lobbyCode,
      occurredAt: '2026-01-01T12:00:02Z',
    });
    expect(applyDirectoryEvent(afterUpsert, removed!).size).toBe(0);
  });
});

describe('reconnectDelay', () => {
  it('grows exponentially and caps at 30 seconds plus jitter', () => {
    expect(reconnectDelay(0)).toBeGreaterThanOrEqual(1_000);
    expect(reconnectDelay(10)).toBeLessThanOrEqual(31_000);
  });
});
