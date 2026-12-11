import type {
  CreateLobbyRequest,
  JoinLobbyParams,
  JoinLobbyResponse,
  LobbyInfo,
  LobbySummary,
  WsTicketResponse,
} from '../model/lobbyTypes';
import { env } from '../../../config/env';
import { requestJson } from '../../../shared/api/httpClient';
import { normalizeLobbyInfo, normalizeLobbySummary } from '../model/lobbyMappers';
import { mockLobbyApi } from './mockLobbyApi';

const USE_MOCK = env.useMockGameApi;

const segment = encodeURIComponent;

export interface ListLobbiesParams {
  draftType?: string;
  availableOnly?: boolean;
  limit?: number;
}

export interface LobbyApi {
  createLobby(req: CreateLobbyRequest): Promise<JoinLobbyResponse>;
  joinLobby(lobbyCode: string, params: JoinLobbyParams): Promise<JoinLobbyResponse>;
  leaveLobby(lobbyCode: string, playerToken: string): Promise<LobbyInfo>;
  kickPlayer(
    lobbyCode: string,
    playerToken: string,
    targetSlotIndex: number
  ): Promise<LobbyInfo>;
  pollLobby(lobbyCode: string, playerToken?: string): Promise<LobbyInfo>;
  startLobby(lobbyCode: string, playerToken: string): Promise<LobbyInfo>;
  listLobbies(params?: ListLobbiesParams): Promise<LobbySummary[]>;
  createWsTicket(lobbyCode: string, playerToken: string): Promise<WsTicketResponse>;
  /** Mock mode only: notify when the in-memory directory changes. */
  subscribeDirectory(listener: () => void): () => void;
}

const realLobbyApi: LobbyApi = {
  /** POST /lobby — returns the lobby plus the host's own playerToken (201). */
  createLobby(req: CreateLobbyRequest): Promise<JoinLobbyResponse> {
    return requestJson<JoinLobbyResponse>('/lobby', {
      method: 'POST',
      body: JSON.stringify(req),
    }).then((res) => ({ ...res, lobby: normalizeLobbyInfo(res.lobby) }));
  },

  joinLobby(
    lobbyCode: string,
    { accountID, displayName, passkey }: JoinLobbyParams
  ): Promise<JoinLobbyResponse> {
    return requestJson<JoinLobbyResponse>(`/lobby/${segment(lobbyCode)}/join`, {
      method: 'POST',
      body: JSON.stringify({
        accountID,
        displayName,
        ...(passkey ? { passkey } : {}),
      }),
    }).then((res) => ({ ...res, lobby: normalizeLobbyInfo(res.lobby) }));
  },

  leaveLobby(lobbyCode: string, playerToken: string): Promise<LobbyInfo> {
    return requestJson<LobbyInfo>(`/lobby/${segment(lobbyCode)}/leave`, {
      method: 'POST',
      body: JSON.stringify({ playerToken }),
    }).then(normalizeLobbyInfo);
  },

  kickPlayer(
    lobbyCode: string,
    playerToken: string,
    targetSlotIndex: number
  ): Promise<LobbyInfo> {
    return requestJson<LobbyInfo>(`/lobby/${segment(lobbyCode)}/kick`, {
      method: 'POST',
      body: JSON.stringify({ playerToken, targetSlotIndex }),
    }).then(normalizeLobbyInfo);
  },

  pollLobby(lobbyCode: string, playerToken?: string): Promise<LobbyInfo> {
    return requestJson<LobbyInfo>(`/lobby/${segment(lobbyCode)}`, {
      headers: playerToken ? { 'X-Player-Token': playerToken } : undefined,
    }).then(normalizeLobbyInfo);
  },

  startLobby(lobbyCode: string, playerToken: string): Promise<LobbyInfo> {
    return requestJson<LobbyInfo>(`/lobby/${segment(lobbyCode)}/start`, {
      method: 'POST',
      body: JSON.stringify({ playerToken }),
    }).then(normalizeLobbyInfo);
  },

  /** GET /lobby — public directory of waiting lobbies (newest first, max 100). */
  listLobbies({ draftType, availableOnly, limit = 100 }: ListLobbiesParams = {}): Promise<
    LobbySummary[]
  > {
    const query = new URLSearchParams();
    if (draftType && draftType !== 'all') query.set('draftType', draftType);
    if (availableOnly) query.set('availableOnly', 'true');
    query.set('limit', String(Math.min(100, Math.max(1, limit))));

    return requestJson<LobbySummary[]>(`/lobby?${query.toString()}`).then((rows) =>
      rows.map(normalizeLobbySummary)
    );
  },

  /** POST /lobby/{code}/ws-ticket — single-use ticket for the lobby socket. */
  createWsTicket(lobbyCode: string, playerToken: string): Promise<WsTicketResponse> {
    return requestJson<WsTicketResponse>(`/lobby/${segment(lobbyCode)}/ws-ticket`, {
      method: 'POST',
      body: JSON.stringify({ playerToken }),
    });
  },

  subscribeDirectory(): () => void {
    return () => {};
  },
};

export const lobbyApi: LobbyApi = USE_MOCK ? mockLobbyApi : realLobbyApi;
