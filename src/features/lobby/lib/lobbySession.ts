const SESSION_KEY = 'lobby_session';
/** Legacy key kept so an in-flight session from an older tab still resumes. */
const LEGACY_TOKEN_KEY = 'lobby_player_token';

export interface StoredLobbySession {
  lobbyCode: string;
  playerToken: string;
  slotIndex: number;
  displayName: string;
  isHost: boolean;
}

export function saveLobbySession(session: StoredLobbySession): void {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  // Keep the legacy key in sync for any older code paths.
  sessionStorage.setItem(LEGACY_TOKEN_KEY, session.playerToken);
}

export function loadLobbySession(lobbyCode: string): StoredLobbySession | null {
  const raw = sessionStorage.getItem(SESSION_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as Partial<StoredLobbySession>;
      if (
        parsed.lobbyCode === lobbyCode &&
        typeof parsed.playerToken === 'string' &&
        typeof parsed.slotIndex === 'number' &&
        typeof parsed.displayName === 'string'
      ) {
        return {
          lobbyCode: parsed.lobbyCode,
          playerToken: parsed.playerToken,
          slotIndex: parsed.slotIndex,
          displayName: parsed.displayName,
          isHost: Boolean(parsed.isHost),
        };
      }
    } catch {
      // Fall through to the legacy token-only store.
    }
  }

  const legacyToken = sessionStorage.getItem(LEGACY_TOKEN_KEY);
  if (!legacyToken) return null;
  return {
    lobbyCode,
    playerToken: legacyToken,
    // Unknown until the snapshot/roster recovers "me".
    slotIndex: -1,
    displayName: '',
    isHost: false,
  };
}

export function clearLobbySession(): void {
  sessionStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(LEGACY_TOKEN_KEY);
}
