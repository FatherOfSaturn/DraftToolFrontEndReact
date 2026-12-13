import { ApiError } from '../../../shared/api/httpClient';
import { lobbyApi } from '../api/lobbyApi';
import type { LobbyInfo } from '../model/lobbyTypes';
import { lobbyJoinErrorMessage } from './lobbyErrors';

/** Why a lobby cannot be joined from the invite link before asking for a name. */
export type LobbyPreflightIssue = 'missing' | 'started' | 'full';

export interface LobbyPreflightState {
  lobby: LobbyInfo | null;
  /** Set inside the state only when the lobby cannot be joined at all. */
  issue: LobbyPreflightIssue | null;
  /** Human-readable copy for `issue`, or for a failed lookup. */
  error: string | null;
}

export function lobbyPreflightIssue(lobby: LobbyInfo): LobbyPreflightIssue | null {
  if (lobby.status !== 'waiting') return 'started';
  if (lobby.players.length >= lobby.maxPlayers) return 'full';
  return null;
}

export function lobbyPreflightError(issue: LobbyPreflightIssue): string {
  switch (issue) {
    case 'started':
      return 'This lobby has already started.';
    case 'full':
      return 'This lobby is now full.';
    case 'missing':
      return 'That lobby no longer exists.';
  }
}

/**
 * Loads the public lobby once so an invite link can ask for the right fields up
 * front and refuse lobbies that can no longer be joined.
 *
 * The public lobby payload includes `privateLobby` (the backend returns the
 * lobby entity with passkey fields ignored). A failed lookup is reported through
 * `error` but is not an `issue`, so a working lobby is never blocked by a
 * preflight quirk.
 */
export async function fetchLobbyPreflight(lobbyCode: string): Promise<LobbyPreflightState> {
  try {
    const lobby = await lobbyApi.pollLobby(lobbyCode);
    const issue = lobbyPreflightIssue(lobby);
    return {
      lobby,
      issue,
      error: issue ? lobbyPreflightError(issue) : null,
    };
  } catch (err) {
    const missing = err instanceof ApiError && err.status === 404;
    return {
      lobby: null,
      issue: missing ? 'missing' : null,
      error: missing
        ? lobbyPreflightError('missing')
        : `Could not check this lobby link. ${lobbyJoinErrorMessage(err)}`,
    };
  }
}
