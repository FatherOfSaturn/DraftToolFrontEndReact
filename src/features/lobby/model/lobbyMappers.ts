import type {
  DraftType,
  LobbyInfo,
  LobbyPlayer,
  LobbyStatus,
  LobbySummary,
} from './lobbyTypes';

const DRAFT_TYPES: DraftType[] = ['pyramid', 'classic', 'burn'];
const LOBBY_STATUSES: LobbyStatus[] = ['waiting', 'starting', 'started'];

export function normalizeDraftType(value: unknown): DraftType {
  const normalized = String(value ?? '').toLowerCase();
  return DRAFT_TYPES.includes(normalized as DraftType) ? (normalized as DraftType) : 'pyramid';
}

export function normalizeLobbyStatus(value: unknown): LobbyStatus {
  const normalized = String(value ?? '').toLowerCase();
  return LOBBY_STATUSES.includes(normalized as LobbyStatus)
    ? (normalized as LobbyStatus)
    : 'waiting';
}

/** Converts a raw REST/WebSocket lobby into the frontend's normalized shape. */
export function normalizeLobbyInfo(raw: LobbyInfo): LobbyInfo {
  const players: LobbyPlayer[] = (raw.players ?? []).map((player) => ({
    ...player,
    lastPollAt: player.lastPollAt ?? raw.createdAt,
  }));

  return {
    ...raw,
    status: normalizeLobbyStatus(raw.status),
    draftType: normalizeDraftType(raw.draftType),
    creatorDisplayName: raw.creatorDisplayName?.trim() || 'Anonymous Player',
    privateLobby: Boolean(raw.privateLobby),
    players,
  };
}

/** Converts a raw directory summary into the normalized frontend shape. */
export function normalizeLobbySummary(raw: LobbySummary): LobbySummary {
  return {
    ...raw,
    status: normalizeLobbyStatus(raw.status),
    draftType: normalizeDraftType(raw.draftType),
    creatorDisplayName: raw.creatorDisplayName?.trim() || 'Anonymous Player',
    privateLobby: Boolean(raw.privateLobby),
    currentPlayers: Number(raw.currentPlayers) || 0,
    minPlayers: Number(raw.minPlayers) || 0,
    maxPlayers: Number(raw.maxPlayers) || 0,
    vacantSlots: Number.isFinite(Number(raw.vacantSlots))
      ? Number(raw.vacantSlots)
      : Math.max(0, (Number(raw.maxPlayers) || 0) - (Number(raw.currentPlayers) || 0)),
    createdAt: raw.createdAt,
    cubeName: raw.cubeName?.trim() || null,
    cubeID: raw.cubeID?.trim() || null,
  };
}
