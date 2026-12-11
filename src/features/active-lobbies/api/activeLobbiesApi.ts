import type { LobbySummary } from '../../lobby/model/lobbyTypes';
import type { ActiveLobby } from '../model/activeLobbyTypes';
import { lobbyApi } from '../../lobby/api/lobbyApi';

/**
 * Maps the shared public directory DTO (`GET /lobby`, `/ws/lobbies`) into the
 * browser's view model.
 *
 * `cubeName` is a requested backend addition. Until the API includes it, use
 * the cube ID rather than inventing a name; see
 * `docs/backend-lobby-integration.md`.
 */
export function toActiveLobby(summary: LobbySummary): ActiveLobby {
  return {
    lobbyCode: summary.lobbyCode,
    cubeName: summary.cubeName || summary.cubeID || 'Unnamed Cube',
    creatorName: summary.creatorDisplayName,
    draftType: summary.draftType,
    playerCount: summary.currentPlayers,
    minPlayers: summary.minPlayers,
    maxPlayers: summary.maxPlayers,
    vacantSlots:
      summary.vacantSlots ??
      Math.max(0, summary.maxPlayers - summary.currentPlayers),
    createdAt: summary.createdAt,
    visibility: summary.privateLobby ? 'private' : 'public',
  };
}

/** One-shot directory fetch used as the initial snapshot / manual retry. */
export async function getActiveLobbies(): Promise<ActiveLobby[]> {
  const summaries = await lobbyApi.listLobbies({ limit: 100 });
  return summaries.map(toActiveLobby);
}
