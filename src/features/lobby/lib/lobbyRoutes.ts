import type { DraftType } from '../model/lobbyTypes';

/**
 * The setup route that owns the lobby view for a given draft format. Join
 * flows send users here with `?lobby=CODE`; the page hydrates the saved
 * session and opens the realtime lobby connection.
 */
export function lobbySetupPath(draftType: DraftType | string): string {
  switch (draftType) {
    case 'classic':
      return '/draft-setup/classic';
    case 'burn':
      return '/draft-setup/burn';
    default:
      return '/draft-setup';
  }
}

export function lobbySetupUrl(draftType: DraftType | string, lobbyCode: string): string {
  return `${lobbySetupPath(draftType)}?lobby=${encodeURIComponent(lobbyCode)}`;
}
