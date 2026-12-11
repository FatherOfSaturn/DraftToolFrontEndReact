import type { LobbyInfo, LobbySummary } from './lobbyTypes';

export type LobbyEventType =
  | 'lobby.snapshot'
  | 'lobby.updated'
  | 'lobby.presence'
  | 'lobby.closed'
  | 'lobby.removed'
  | 'error';

export interface LobbyEvent {
  type: LobbyEventType;
  lobbyCode: string;
  revision: number;
  /** Current host slot. May be null/omitted (e.g. a disconnect presence event). */
  hostSlotIndex: number | null;
  onlineSlots: number[];
  /** Full lobby state for snapshot/updated events. */
  lobby?: LobbyInfo;
  occurredAt: string;
  message?: string;
}

export type LobbyDirectoryEventType =
  | 'lobby.directory.snapshot'
  | 'lobby.directory.upsert'
  | 'lobby.directory.removed';

export interface LobbyDirectoryEvent {
  type: LobbyDirectoryEventType;
  revision: number;
  lobbies?: LobbySummary[];
  lobby?: LobbySummary;
  lobbyCode?: string;
  occurredAt: string;
}

export type LobbyConnectionMode = 'connecting' | 'live' | 'polling' | 'closed';
export type LobbyDirectoryMode = 'connecting' | 'live' | 'polling' | 'offline';
