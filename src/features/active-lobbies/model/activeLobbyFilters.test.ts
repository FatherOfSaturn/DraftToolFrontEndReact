import { describe, expect, it } from 'vitest';
import {
  DEFAULT_ACTIVE_LOBBY_FILTERS,
  filterActiveLobbies,
  formatRelativeTime,
  selectActiveLobbies,
  sortActiveLobbies,
} from './activeLobbyFilters';
import type { ActiveLobby } from './activeLobbyTypes';

const NOW = Date.parse('2026-01-01T12:00:00.000Z');

function lobby(overrides: Partial<ActiveLobby> = {}): ActiveLobby {
  return {
    lobbyCode: 'AG-1000',
    cubeName: 'Test Cube',
    creatorName: 'Tester',
    draftType: 'classic',
    playerCount: 2,
    minPlayers: 4,
    maxPlayers: 8,
    vacantSlots: 6,
    createdAt: new Date(NOW - 4 * 60_000).toISOString(),
    visibility: 'public',
    ...overrides,
  };
}

describe('filterActiveLobbies', () => {
  const lobbies = [
    lobby({ lobbyCode: 'AG-1', cubeName: 'InnistradInspired', creatorName: 'VoidWalker_99' }),
    lobby({
      lobbyCode: 'AG-2',
      cubeName: 'Vintage Powered Cube',
      creatorName: 'Mage_of_Mirrors',
      draftType: 'burn',
      playerCount: 4,
      maxPlayers: 4,
      visibility: 'private',
    }),
    lobby({ lobbyCode: 'AG-3', cubeName: 'Pauper Arena', creatorName: 'Chronos_Shift', draftType: 'pyramid' }),
  ];

  it('matches cube name, creator, and code case-insensitively', () => {
    const base = { ...DEFAULT_ACTIVE_LOBBY_FILTERS };
    expect(filterActiveLobbies(lobbies, { ...base, search: 'innistrad' }).map((l) => l.lobbyCode)).toEqual(['AG-1']);
    expect(filterActiveLobbies(lobbies, { ...base, search: 'MAGE_OF' }).map((l) => l.lobbyCode)).toEqual(['AG-2']);
    expect(filterActiveLobbies(lobbies, { ...base, search: 'ag-3' }).map((l) => l.lobbyCode)).toEqual(['AG-3']);
  });

  it('filters by draft type', () => {
    const base = { ...DEFAULT_ACTIVE_LOBBY_FILTERS };
    expect(filterActiveLobbies(lobbies, { ...base, draftType: 'burn' }).map((l) => l.lobbyCode)).toEqual(['AG-2']);
  });

  it('can hide private lobbies', () => {
    const base = { ...DEFAULT_ACTIVE_LOBBY_FILTERS };
    const result = filterActiveLobbies(lobbies, { ...base, hidePrivate: true });
    expect(result.map((l) => l.lobbyCode)).toEqual(['AG-1', 'AG-3']);
  });

  it('can hide full lobbies', () => {
    const base = { ...DEFAULT_ACTIVE_LOBBY_FILTERS };
    const result = filterActiveLobbies(lobbies, { ...base, hideFull: true });
    expect(result.map((l) => l.lobbyCode)).toEqual(['AG-1', 'AG-3']);
  });

  it('combines every filter', () => {
    const base = { ...DEFAULT_ACTIVE_LOBBY_FILTERS };
    const result = filterActiveLobbies(lobbies, {
      ...base,
      search: 'arena',
      draftType: 'pyramid',
      hidePrivate: true,
      hideFull: true,
    });
    expect(result.map((l) => l.lobbyCode)).toEqual(['AG-3']);
  });
});

describe('sortActiveLobbies', () => {
  it('sorts newest first for the time sort', () => {
    const older = lobby({ lobbyCode: 'OLD', createdAt: new Date(NOW - 60 * 60_000).toISOString() });
    const newer = lobby({ lobbyCode: 'NEW', createdAt: new Date(NOW - 1 * 60_000).toISOString() });
    expect(sortActiveLobbies([older, newer], 'time').map((l) => l.lobbyCode)).toEqual(['NEW', 'OLD']);
  });

  it('sorts fullest first for the players sort, breaking ties by newest', () => {
    const full = lobby({ lobbyCode: 'FULL', playerCount: 8, maxPlayers: 8, createdAt: new Date(NOW - 30 * 60_000).toISOString() });
    const newerHalf = lobby({ lobbyCode: 'NEW-HALF', playerCount: 4, createdAt: new Date(NOW - 1 * 60_000).toISOString() });
    const olderHalf = lobby({ lobbyCode: 'OLD-HALF', playerCount: 4, createdAt: new Date(NOW - 10 * 60_000).toISOString() });
    expect(sortActiveLobbies([olderHalf, full, newerHalf], 'players').map((l) => l.lobbyCode)).toEqual([
      'FULL',
      'NEW-HALF',
      'OLD-HALF',
    ]);
  });
});

describe('selectActiveLobbies', () => {
  it('applies filters and sorting together', () => {
    const lobbies = [
      lobby({ lobbyCode: 'A', playerCount: 2 }),
      lobby({ lobbyCode: 'B', playerCount: 6 }),
      lobby({ lobbyCode: 'C', playerCount: 4, visibility: 'private' }),
    ];
    const result = selectActiveLobbies(lobbies, {
      ...DEFAULT_ACTIVE_LOBBY_FILTERS,
      hidePrivate: true,
      sort: 'players',
    });
    expect(result.map((l) => l.lobbyCode)).toEqual(['B', 'A']);
  });
});

describe('formatRelativeTime', () => {
  it('formats recent, minute, hour and day ranges', () => {
    expect(formatRelativeTime(new Date(NOW - 10_000).toISOString(), NOW)).toBe('just now');
    expect(formatRelativeTime(new Date(NOW - 4 * 60_000).toISOString(), NOW)).toBe('4m ago');
    expect(formatRelativeTime(new Date(NOW - 65 * 60_000).toISOString(), NOW)).toBe('1h ago');
    expect(formatRelativeTime(new Date(NOW - 26 * 60 * 60_000).toISOString(), NOW)).toBe('1d ago');
  });

  it('never shows a negative age and tolerates invalid dates', () => {
    expect(formatRelativeTime(new Date(NOW + 60_000).toISOString(), NOW)).toBe('just now');
    expect(formatRelativeTime('not-a-date', NOW)).toBe('—');
  });
});
