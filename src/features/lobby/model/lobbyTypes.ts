export type DraftType = 'pyramid' | 'classic' | 'burn';
export type LobbyStatus = 'waiting' | 'starting' | 'started';

export interface LobbyPlayer {
  accountID: string | null;
  displayName: string;
  slotIndex: number;
  /**
   * The backend never serializes player tokens in lobby responses
   * (`@JsonIgnore`) — each owner only receives their own token once, in the
   * create/join response. Present only in mock mode.
   */
  playerToken?: string;
  lastPollAt: string;
}

export interface LobbyInfo {
  lobbyCode: string;
  draftType: DraftType;
  config: Record<string, unknown>;
  hostAccountID: string;
  /** Display name captured when the lobby was created (backend 605cc3d+). */
  creatorDisplayName: string;
  players: LobbyPlayer[];
  minPlayers: number;
  maxPlayers: number;
  gameID: string | null;
  /** Joining requires the lobby passkey (backend 605cc3d+). */
  privateLobby: boolean;
  status: LobbyStatus;
  createdAt: string;
  hostAloneSince: string | null;
}

/**
 * Public directory entry returned by `GET /lobby` and pushed over
 * `/ws/lobbies`. It intentionally omits player tokens, passkeys, and config.
 *
 * `cubeName`/`cubeID` are optional here because older backend builds do not
 * include them yet; see `docs/backend-lobby-integration.md` for the requested
 * summary fields. The frontend falls back to `cubeID` and then a placeholder.
 */
export interface LobbySummary {
  lobbyCode: string;
  draftType: DraftType;
  creatorDisplayName: string;
  privateLobby: boolean;
  currentPlayers: number;
  minPlayers: number;
  maxPlayers: number;
  vacantSlots: number;
  status: LobbyStatus;
  createdAt: string;
  cubeName?: string | null;
  cubeID?: string | null;
}

export interface CreateLobbyRequest {
  draftType: DraftType;
  config: Record<string, unknown>;
  /** Omit for guests; the backend generates a private guest marker. */
  hostAccountID?: string | null;
  hostDisplayName: string;
  minPlayers?: number;
  maxPlayers?: number;
  privateLobby?: boolean;
  passkey?: string | null;
}

export interface JoinLobbyRequest {
  accountID: string | null;
  displayName: string;
  passkey?: string | null;
}

/** Arguments for joining a lobby; older call sites passed these positionally. */
export interface JoinLobbyParams {
  accountID: string | null;
  displayName: string;
  passkey?: string | null;
}

export interface JoinLobbyResponse {
  lobby: LobbyInfo;
  playerToken: string;
}

export interface LeaveLobbyRequest {
  playerToken: string;
}

export interface KickPlayerRequest {
  /** The caller's own lobby token (proves host identity for a kick). */
  playerToken: string;
  /** Slot index of the player to remove — the target token is resolved server-side. */
  targetSlotIndex: number;
}

export interface StartGameRequest {
  /** The caller's own lobby token (proves host identity to start). */
  playerToken: string;
}

export interface WsTicketRequest {
  playerToken: string;
}

export interface WsTicketResponse {
  ticket: string;
  expiresAt: string;
  /** Relative path including the single-use `ticket` query parameter. */
  websocketPath: string;
}
