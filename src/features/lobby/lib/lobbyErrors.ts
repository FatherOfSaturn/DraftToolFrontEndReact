import { ApiError } from '../../../shared/api/httpClient';

/** Context for mapping a join failure to copy. */
export interface LobbyJoinErrorContext {
  privateLobby?: boolean;
}

/**
 * The backend returns a descriptive `{"message": "..."}` body for refused
 * requests. `ApiError.message` embeds it, so the error text is the fallback
 * when the caller has not parsed the JSON body separately.
 */
function errorBodyMessage(err: unknown): string {
  return (err instanceof Error ? err.message : '').toLowerCase();
}

const DEFAULT_JOIN_MESSAGE = 'Could not join the lobby.';

/**
 * Turns REST join failures into actionable messages. The backend returns 403
 * for a missing/incorrect private passkey, 409 for join conflicts, 404 for a
 * vanished lobby, and 429 for rate limiting. The backend's descriptive body is
 * already embedded in `ApiError.message`, so no separate body argument is
 * needed.
 */
export function lobbyJoinErrorMessage(
  err: unknown,
  context: LobbyJoinErrorContext = {}
): string {
  const details = errorBodyMessage(err);

  if (err instanceof ApiError) {
    if (err.status === 403) {
      // A 403 is only a passkey problem when the backend says so; other 403s
      // (for example a rejected origin or an invalidated session) are not.
      if (details.includes('passkey') || context.privateLobby) {
        return 'That passkey is incorrect. Check it with the host and try again.';
      }
      return 'You are not allowed to join this lobby.';
    }
    if (err.status === 404) {
      return 'That lobby no longer exists.';
    }
    if (err.status === 429) {
      const wait = err.retryAfterSeconds
        ? ` Try again in ${err.retryAfterSeconds} seconds.`
        : ' Try again in a moment.';
      return `Too many join attempts.${wait}`;
    }
    if (err.status === 409) {
      if (details.includes('already in lobby')) {
        return 'You are already in this lobby.';
      }
      if (details.includes('name is already taken')) {
        return 'That display name is already taken in this lobby.';
      }
      if (details.includes('lobby is full')) {
        return 'This lobby is now full.';
      }
      if (details.includes('no longer accepting')) {
        return 'This lobby has already started.';
      }
    }
  }

  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();
  if (lower.includes('incorrect passkey') || lower.includes('invalid passkey')) {
    return 'That passkey is incorrect. Check it with the host and try again.';
  }
  if (lower.includes('already in lobby')) {
    return 'You are already in this lobby.';
  }
  if (lower.includes('name is already taken')) {
    return 'That display name is already taken in this lobby.';
  }
  if (lower.includes('lobby is full')) {
    return 'This lobby is now full.';
  }
  if (lower.includes('no longer accepting') || lower.includes('already started')) {
    return 'This lobby has already started.';
  }
  if (lower.includes('lobby not found')) {
    return 'That lobby no longer exists.';
  }

  return (err instanceof Error ? err.message.trim() : '') || DEFAULT_JOIN_MESSAGE;
}

/**
 * True when a join failure is specifically a passkey problem. Checks the
 * backend message (and the error text, which already embeds it) so an unrelated
 * forbidden response does not reveal the passkey field.
 */
export function isPasskeyError(err: unknown): boolean {
  return errorBodyMessage(err).includes('passkey');
}
