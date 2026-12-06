import { describe, expect, it } from 'vitest';
import { getActiveLobbies } from './activeLobbiesApi';

describe('getActiveLobbies (stub)', () => {
  it('returns the sample lobbies with a complete shape', async () => {
    const lobbies = await getActiveLobbies();

    expect(lobbies).toHaveLength(5);
    for (const lobby of lobbies) {
      expect(lobby.lobbyCode).toMatch(/^AG-\d{4}$/);
      expect(lobby.cubeName.length).toBeGreaterThan(0);
      expect(lobby.creatorName.length).toBeGreaterThan(0);
      expect(['pyramid', 'classic', 'burn']).toContain(lobby.draftType);
      expect(lobby.playerCount).toBeGreaterThan(0);
      expect(lobby.playerCount).toBeLessThanOrEqual(lobby.maxPlayers);
      expect(['public', 'private']).toContain(lobby.visibility);
      expect(Number.isNaN(Date.parse(lobby.createdAt))).toBe(false);
    }
  });

  it('includes both private and full lobbies so the filters are demonstrable', async () => {
    const lobbies = await getActiveLobbies();
    expect(lobbies.some((l) => l.visibility === 'private')).toBe(true);
    expect(lobbies.some((l) => l.playerCount >= l.maxPlayers)).toBe(true);
    expect(lobbies.some((l) => l.visibility === 'public' && l.playerCount < l.maxPlayers)).toBe(true);
  });
});
