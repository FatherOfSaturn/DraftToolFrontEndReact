import { describe, expect, it } from 'vitest';
import { ApiError } from '../../../shared/api/httpClient';
import { isPasskeyError, lobbyJoinErrorMessage } from './lobbyErrors';

describe('lobbyJoinErrorMessage', () => {
  it('treats a passkey rejection as a passkey problem', () => {
    const err = new ApiError(403, 'POST', '/lobby/ABCD2345/join', '{"message":"Invalid passkey for private lobby"}');

    expect(isPasskeyError(err)).toBe(true);
    expect(lobbyJoinErrorMessage(err)).toBe(
      'That passkey is incorrect. Check it with the host and try again.'
    );
  });

  it('does not call an unrelated 403 a passkey problem', () => {
    const err = new ApiError(403, 'POST', '/lobby/ABCD2345/join', '');

    expect(isPasskeyError(err)).toBe(false);
    expect(lobbyJoinErrorMessage(err)).toBe('You are not allowed to join this lobby.');
  });

  it('reads the backend message from the error body', () => {
    const err = new ApiError(409, 'POST', '/lobby/ABCD2345/join', 'Lobby is full');

    expect(lobbyJoinErrorMessage(err)).toBe('This lobby is now full.');
  });

  it('maps a started lobby and a malformed general error', () => {
    const started = new ApiError(
      409,
      'POST',
      '/lobby/ABCD2345/join',
      'Lobby ABCD2345 is no longer accepting players'
    );
    expect(lobbyJoinErrorMessage(started)).toBe('This lobby has already started.');

    expect(lobbyJoinErrorMessage(new Error(''))).toBe('Could not join the lobby.');
  });
});
