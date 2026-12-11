import { normalizeLobbyInfo, normalizeLobbySummary } from './lobbyMappers';
import type { LobbySummary } from './lobbyTypes';
import type {
  LobbyDirectoryEvent,
  LobbyEvent,
  LobbyEventType,
} from './lobbyRealtimeTypes';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function toNumberArray(value: unknown): number[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => Number(item))
    .filter((item) => Number.isInteger(item) && item >= 0);
}

function toNullableInteger(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isInteger(parsed) ? parsed : null;
}

const LOBBY_EVENT_TYPES: LobbyEventType[] = [
  'lobby.snapshot',
  'lobby.updated',
  'lobby.presence',
  'lobby.closed',
  'lobby.removed',
  'error',
];

/** Parses one `/ws/lobby/{code}` message. Returns null for unknown payloads. */
export function parseLobbyEvent(data: unknown): LobbyEvent | null {
  if (!isRecord(data)) return null;
  const type = String(data.type ?? '');
  if (!LOBBY_EVENT_TYPES.includes(type as LobbyEventType)) return null;

  return {
    type: type as LobbyEventType,
    lobbyCode: String(data.lobbyCode ?? ''),
    revision: Number(data.revision) || 0,
    hostSlotIndex: toNullableInteger(data.hostSlotIndex),
    onlineSlots: toNumberArray(data.onlineSlots),
    lobby: isRecord(data.lobby) ? normalizeLobbyInfo(data.lobby as never) : undefined,
    occurredAt: String(data.occurredAt ?? ''),
    message: typeof data.message === 'string' ? data.message : undefined,
  };
}

/** Parses one `/ws/lobbies` message. Returns null for unknown payloads. */
export function parseDirectoryEvent(data: unknown): LobbyDirectoryEvent | null {
  if (!isRecord(data)) return null;
  const type = String(data.type ?? '');
  if (
    type !== 'lobby.directory.snapshot' &&
    type !== 'lobby.directory.upsert' &&
    type !== 'lobby.directory.removed'
  ) {
    return null;
  }

  return {
    type,
    revision: Number(data.revision) || 0,
    lobbies: Array.isArray(data.lobbies)
      ? data.lobbies
          .filter(isRecord)
          .map((item) => normalizeLobbySummary(item as unknown as LobbySummary))
      : undefined,
    lobby: isRecord(data.lobby)
      ? normalizeLobbySummary(data.lobby as unknown as LobbySummary)
      : undefined,
    lobbyCode: typeof data.lobbyCode === 'string' ? data.lobbyCode : undefined,
    occurredAt: String(data.occurredAt ?? ''),
  };
}

/**
 * Directory state is a map keyed by lobby code. Snapshot replaces it, upsert
 * replaces one entry, and removal deletes one entry. Always return a new map so
 * React re-renders.
 */
export function applyDirectoryEvent(
  current: ReadonlyMap<string, LobbySummary>,
  event: LobbyDirectoryEvent
): Map<string, LobbySummary> {
  if (event.type === 'lobby.directory.snapshot') {
    return new Map((event.lobbies ?? []).map((lobby) => [lobby.lobbyCode, lobby]));
  }

  const next = new Map(current);
  if (event.type === 'lobby.directory.upsert' && event.lobby) {
    next.set(event.lobby.lobbyCode, event.lobby);
  } else if (event.type === 'lobby.directory.removed' && event.lobbyCode) {
    next.delete(event.lobbyCode);
  }
  return next;
}

/** Exponential backoff with jitter, capped at 30 seconds. */
export function reconnectDelay(attempt: number): number {
  const base = Math.min(30_000, 1_000 * 2 ** Math.max(0, attempt));
  const jitter = Math.floor(Math.random() * Math.min(1_000, base * 0.25));
  return base + jitter;
}
