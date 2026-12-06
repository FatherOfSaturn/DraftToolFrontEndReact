import type { ActiveLobby } from '../model/activeLobbyTypes';

/**
 * ============================================================================
 * STUB — Active lobbies list (no backend yet)
 * ============================================================================
 *
 * This module is the single seam between the Active Lobbies screen and the
 * network. When the backend contract is available, replace the body of
 * `getActiveLobbies` below; the page, filters and components do not change.
 *
 * Wiring the real call
 * --------------------
 * 1. Add the endpoint to `src/config/env.ts` world only if it needs a path
 *    override — otherwise `requestJson` from `../../../shared/api/httpClient`
 *    already points at `env.apiBaseUrl`.
 * 2. Replace the stub resolver with a call such as:
 *
 *      import { requestJson } from '../../../shared/api/httpClient';
 *
 *      export async function getActiveLobbies(): Promise<ActiveLobby[]> {
 *        const response = await requestJson<ActiveLobbiesResponse>('/lobby/active');
 *        return response.lobbies.map(toActiveLobby);
 *      }
 *
 * 3. Expected response shape (adjust if the backend names differ, and keep
 *    the mapping inside this module so components stay decoupled):
 *
 *      interface ActiveLobbiesResponse {
 *        lobbies: Array<{
 *          lobbyCode: string;
 *          cubeName: string;
 *          creatorName: string;
 *          draftType: 'pyramid' | 'classic' | 'burn';
 *          playerCount: number;
 *          maxPlayers: number;
 *          createdAt: string; // ISO-8601
 *          visibility: 'public' | 'private';
 *        }>;
 *      }
 *
 * 4. If the backend prefers server-side search/filter/sort, pass the
 *    `ActiveLobbyFilterState` values as query parameters and delete the
 *    client-side `selectActiveLobbies` call in the page — the filter component
 *    already emits the full state.
 * 5. The modal's Join action is intentionally inert for now; when a join
 *    endpoint exists, perform it from `ActiveLobbiesPage.handleJoin` instead
 *    of showing the placeholder toast.
 * ============================================================================
 */

const MOCK_DELAY_MS = 300;

interface StubLobbySeed extends Omit<ActiveLobby, 'createdAt'> {
  /** How long ago the lobby was created, so relative labels stay realistic. */
  createdAtMinutesAgo: number;
}

const STUB_LOBBIES: StubLobbySeed[] = [
  {
    lobbyCode: 'AG-8842',
    cubeName: 'InnistradInspired',
    creatorName: 'VoidWalker_99',
    draftType: 'classic',
    playerCount: 6,
    maxPlayers: 8,
    visibility: 'public',
    createdAtMinutesAgo: 4,
  },
  {
    lobbyCode: 'AG-7719',
    cubeName: 'Vintage Powered Cube',
    creatorName: 'Mage_of_Mirrors',
    draftType: 'burn',
    playerCount: 4,
    maxPlayers: 4,
    visibility: 'private',
    createdAtMinutesAgo: 18,
  },
  {
    lobbyCode: 'AG-6504',
    cubeName: 'Pauper Arena',
    creatorName: 'Chronos_Shift',
    draftType: 'pyramid',
    playerCount: 1,
    maxPlayers: 2,
    visibility: 'public',
    createdAtMinutesAgo: 32,
  },
  {
    lobbyCode: 'AG-5190',
    cubeName: 'Khans Remastered',
    creatorName: 'Elven_Ranger',
    draftType: 'classic',
    playerCount: 10,
    maxPlayers: 12,
    visibility: 'public',
    createdAtMinutesAgo: 65,
  },
  {
    lobbyCode: 'AG-4412',
    cubeName: 'Ravnica Guilds 360',
    creatorName: 'NivMizzet_IX',
    draftType: 'burn',
    playerCount: 5,
    maxPlayers: 8,
    visibility: 'private',
    createdAtMinutesAgo: 72,
  },
];

function delay<T>(value: T): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), MOCK_DELAY_MS));
}

/** Returns the stubbed lobby list. See the module header for the real wiring. */
export async function getActiveLobbies(): Promise<ActiveLobby[]> {
  const now = Date.now();
  const lobbies = STUB_LOBBIES.map(({ createdAtMinutesAgo, ...lobby }) => ({
    ...lobby,
    createdAt: new Date(now - createdAtMinutesAgo * 60_000).toISOString(),
  }));
  return delay(lobbies);
}
