/**
 * View-model types for the Active Lobbies browser. The directory is mapped from
 * the shared `LobbySummary` contract in `activeLobbiesApi.ts`, keeping the
 * components decoupled from REST/WebSocket payloads.
 */

export type ActiveLobbyDraftType = 'pyramid' | 'classic' | 'burn';
export type ActiveLobbyVisibility = 'public' | 'private';

export interface ActiveLobby {
  /** Backend lobby code, eight uppercase alphanumerics. */
  lobbyCode: string;
  cubeName: string;
  creatorName: string;
  draftType: ActiveLobbyDraftType;
  playerCount: number;
  minPlayers: number;
  maxPlayers: number;
  vacantSlots: number;
  /** ISO timestamp of when the lobby was created. */
  createdAt: string;
  visibility: ActiveLobbyVisibility;
}

export const DRAFT_TYPE_LABELS: Record<ActiveLobbyDraftType, string> = {
  pyramid: 'Pyramid',
  classic: 'Classic',
  burn: 'Burn',
};

/** Badge classes per draft type, matching the existing ritual colour language. */
export const DRAFT_TYPE_BADGE_CLASSES: Record<ActiveLobbyDraftType, string> = {
  pyramid: 'bg-primary/10 border-primary/30 text-primary',
  classic: 'bg-secondary/10 border-secondary/30 text-secondary',
  burn: 'bg-tertiary/10 border-tertiary/30 text-tertiary',
};

/**
 * Ordered options for the draft-type filter. Add new formats here (and to the
 * `ActiveLobbyDraftType` union + label/badge maps) to grow the list.
 */
export const DRAFT_TYPE_OPTIONS: { value: ActiveLobbyDraftType; label: string }[] = [
  { value: 'burn', label: DRAFT_TYPE_LABELS.burn },
  { value: 'classic', label: DRAFT_TYPE_LABELS.classic },
  { value: 'pyramid', label: DRAFT_TYPE_LABELS.pyramid },
];

const AVATAR_CLASSES = [
  'bg-primary/20 border-primary/40 text-primary',
  'bg-secondary/20 border-secondary/40 text-secondary',
  'bg-tertiary/20 border-tertiary/40 text-tertiary',
];

export function isLobbyFull(
  lobby: Pick<ActiveLobby, 'playerCount' | 'maxPlayers' | 'vacantSlots'>
): boolean {
  return lobby.vacantSlots <= 0 || lobby.playerCount >= lobby.maxPlayers;
}

export function creatorInitial(name: string): string {
  return name.trim().charAt(0).toUpperCase() || '?';
}

/** Stable avatar colour derived from the creator name, so rows don't flicker on re-render. */
export function creatorAvatarClass(name: string): string {
  let hash = 0;
  for (const char of name) {
    hash = (hash + char.charCodeAt(0)) % AVATAR_CLASSES.length;
  }
  return AVATAR_CLASSES[hash];
}
