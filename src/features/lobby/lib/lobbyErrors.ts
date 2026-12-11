import { ApiError } from '../../../shared/api/httpClient';

export interface LobbyJoinErrorContext {
  privateLobby?: boolean;
}

/**
 * Turns REST join failures into actionable messages. The backend returns 403
 * for a missing/incorrect private passkey, 409 for join conflicts, 404 for a
 * vanished lobby, and 429 for rate limiting.
 */
export function lobbyJoinErrorMessage(err: unknown, context: LobbyJoinErrorContext = {}): string {
  if (err instanceof ApiError) {
    const details = err.message.toLowerCase();

    if (err.status === 403) {
      return context.privateLobby
        ? 'That passkey is incorrect. Check it with the host and try again.'
        : 'You are not allowed to join this lobby.';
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

  return raw || 'Could not join the lobby.';
}

/** True when a join failure looks like a private-lobby passkey problem. */
export function isPasskeyError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message.toLowerCase() : '';
  return (
    (err instanceof ApiError && err.status === 403) ||
    raw.includes('passkey')
  );
}
