import type {
  CreateLobbyRequest,
  JoinLobbyParams,
  LobbyInfo,
  LobbyPlayer,
  LobbySummary,
  WsTicketResponse,
} from '../model/lobbyTypes';
import type { GameCreationInfo } from '../../draft/model/gameTypes';
import type { BurnCreateGameRequest } from '../../draft/model/burnGameTypes';
import { mockGameApi } from '../../draft/api/mockGameApi';
import { mockBurnGameApi } from '../../draft/api/mockBurnGameApi';

const MOCK_DELAY_MS = 300;

const LOBBY_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

interface StoredLobby {
  info: LobbyInfo;
  passkey: string | null;
  cubeName: string;
  createdAtMs: number;
}

const store = new Map<string, StoredLobby>();
const directoryListeners = new Set<() => void>();

function delay<T>(value: T): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), MOCK_DELAY_MS));
}

function nowISO(): string {
  return new Date().toISOString();
}

function generateCode(): string {
  let code: string;
  do {
    code = '';
    for (let i = 0; i < 8; i++) {
      code += LOBBY_CODE_CHARS[Math.floor(Math.random() * LOBBY_CODE_CHARS.length)];
    }
  } while (store.has(code));
  return code;
}

function cloneInfo(info: LobbyInfo): LobbyInfo {
  return JSON.parse(JSON.stringify(info));
}

function cubeNameFromConfig(config: Record<string, unknown>): string {
  const name = config.cubeName ?? config.cubeID;
  return typeof name === 'string' && name.trim() ? name.trim() : 'Custom Cube';
}

function summaryFor(stored: StoredLobby): LobbySummary {
  const { info } = stored;
  const currentPlayers = info.players.length;
  return {
    lobbyCode: info.lobbyCode,
    draftType: info.draftType,
    creatorDisplayName: info.creatorDisplayName,
    privateLobby: info.privateLobby,
    currentPlayers,
    minPlayers: info.minPlayers,
    maxPlayers: info.maxPlayers,
    vacantSlots: Math.max(0, info.maxPlayers - currentPlayers),
    status: info.status,
    createdAt: info.createdAt,
    // The real summary omits config; mock mode can expose the cube directly.
    cubeName: stored.cubeName,
    cubeID: stored.cubeName,
  };
}

function notifyDirectory(): void {
  for (const listener of directoryListeners) {
    listener();
  }
}

function seedLobby(options: {
  lobbyCode: string;
  draftType: LobbyInfo['draftType'];
  cubeName: string;
  creator: string;
  playerCount: number;
  minPlayers: number;
  maxPlayers: number;
  privateLobby?: boolean;
  passkey?: string;
  minutesAgo: number;
}): void {
  const createdAt = new Date(Date.now() - options.minutesAgo * 60_000).toISOString();
  const players: LobbyPlayer[] = Array.from({ length: options.playerCount }, (_, slotIndex) => ({
    accountID: slotIndex === 0 ? `mock-host-${options.lobbyCode}` : `mock-player-${options.lobbyCode}-${slotIndex}`,
    displayName:
      slotIndex === 0 ? options.creator : `${options.creator}_guest${slotIndex}`,
    slotIndex,
    playerToken: `mock-token-${options.lobbyCode}-${slotIndex}`,
    lastPollAt: createdAt,
  }));

  store.set(options.lobbyCode, {
    info: {
      lobbyCode: options.lobbyCode,
      draftType: options.draftType,
      config: { cubeName: options.cubeName, cubeID: options.cubeName },
      hostAccountID: `mock-host-${options.lobbyCode}`,
      creatorDisplayName: options.creator,
      players,
      minPlayers: options.minPlayers,
      maxPlayers: options.maxPlayers,
      gameID: null,
      privateLobby: Boolean(options.privateLobby),
      status: 'waiting',
      createdAt,
      hostAloneSince: null,
    },
    passkey: options.passkey ?? null,
    cubeName: options.cubeName,
    createdAtMs: Date.now() - options.minutesAgo * 60_000,
  });
}

seedLobby({
  lobbyCode: 'MOCKPYR1',
  draftType: 'pyramid',
  cubeName: 'Pyramid Starter Cube',
  creator: 'VoidWalker_99',
  playerCount: 1,
  minPlayers: 2,
  maxPlayers: 2,
  minutesAgo: 4,
});
seedLobby({
  lobbyCode: 'MOCKCLS1',
  draftType: 'classic',
  cubeName: 'Innistrad Remastered',
  creator: 'Mage_of_Mirrors',
  playerCount: 6,
  minPlayers: 4,
  maxPlayers: 8,
  minutesAgo: 18,
});
seedLobby({
  lobbyCode: 'MOCKBRN1',
  draftType: 'burn',
  cubeName: 'Vintage Powered Cube',
  creator: 'Chronos_Shift',
  playerCount: 4,
  minPlayers: 4,
  maxPlayers: 4,
  privateLobby: true,
  passkey: 'friends-only',
  minutesAgo: 32,
});
seedLobby({
  lobbyCode: 'MOCKCLS2',
  draftType: 'classic',
  cubeName: 'Khans Remastered',
  creator: 'Elven_Ranger',
  playerCount: 10,
  minPlayers: 4,
  maxPlayers: 12,
  minutesAgo: 65,
});
seedLobby({
  lobbyCode: 'MOCKPYR2',
  draftType: 'pyramid',
  cubeName: 'Pauper Arena',
  creator: 'NivMizzet_IX',
  playerCount: 1,
  minPlayers: 2,
  maxPlayers: 2,
  privateLobby: true,
  passkey: 'friends-only',
  minutesAgo: 72,
});

export const mockLobbyApi = {
  async createLobby(req: CreateLobbyRequest): Promise<{ lobby: LobbyInfo; playerToken: string }> {
    const isPrivate = Boolean(req.privateLobby);
    const passkey = req.passkey?.trim() ?? '';
    if (isPrivate && !passkey) {
      throw new Error('passkey is required for a private lobby');
    }

    const lobbyCode = generateCode();
    const now = nowISO();
    const playerToken = crypto.randomUUID();
    // Mirror the backend's guest-host marker: the mock keeps a synthetic
    // account ID so its token/account host checks stay self-contained.
    const hostAccountID = req.hostAccountID ?? `guest-${crypto.randomUUID()}`;

    const hostPlayer: LobbyPlayer = {
      accountID: hostAccountID,
      displayName: req.hostDisplayName,
      slotIndex: 0,
      playerToken,
      lastPollAt: now,
    };

    const minPlayers =
      req.minPlayers ??
      (req.draftType === 'pyramid' ? 2 : req.draftType === 'classic' ? 4 : 2);
    const maxPlayers =
      req.maxPlayers ?? (req.draftType === 'pyramid' ? 2 : 12);

    const info: LobbyInfo = {
      lobbyCode,
      draftType: req.draftType,
      config: req.config,
      hostAccountID,
      creatorDisplayName: req.hostDisplayName,
      players: [hostPlayer],
      minPlayers,
      maxPlayers,
      gameID: null,
      privateLobby: isPrivate,
      status: 'waiting',
      createdAt: now,
      hostAloneSince: null,
    };

    store.set(lobbyCode, {
      info,
      passkey: isPrivate ? passkey : null,
      cubeName: cubeNameFromConfig(req.config),
      createdAtMs: Date.now(),
    });
    notifyDirectory();

    return delay({ lobby: cloneInfo(info), playerToken });
  },

  async joinLobby(
    lobbyCode: string,
    { accountID, displayName, passkey }: JoinLobbyParams
  ): Promise<{ lobby: LobbyInfo; playerToken: string }> {
    const stored = store.get(lobbyCode);
    if (!stored) throw new Error('Lobby not found');
    if (stored.info.status !== 'waiting') throw new Error('Lobby already started');

    if (stored.info.privateLobby && (passkey?.trim() ?? '') !== stored.passkey) {
      throw new Error('Invalid passkey for private lobby');
    }

    if (accountID) {
      const existing = stored.info.players.find((p) => p.accountID === accountID);
      if (existing) throw new Error('Already in lobby');
    }

    const normalizedName = displayName.trim().toLowerCase();
    const nameTaken = stored.info.players.some(
      (p) => p.displayName.trim().toLowerCase() === normalizedName
    );
    if (nameTaken) throw new Error('That name is already taken in this lobby');

    if (stored.info.players.length >= stored.info.maxPlayers) {
      throw new Error('Lobby is full');
    }

    const taken = new Set(stored.info.players.map((p) => p.slotIndex));
    let slotIndex = 0;
    while (taken.has(slotIndex)) slotIndex++;

    const playerToken = crypto.randomUUID();
    const now = nowISO();

    const player: LobbyPlayer = {
      accountID,
      displayName: displayName.trim(),
      slotIndex,
      playerToken,
      lastPollAt: now,
    };

    stored.info.players.push(player);
    stored.info.hostAloneSince = null;
    notifyDirectory();

    return delay({ lobby: cloneInfo(stored.info), playerToken });
  },

  async leaveLobby(lobbyCode: string, playerToken: string): Promise<LobbyInfo> {
    const stored = store.get(lobbyCode);
    if (!stored) throw new Error('Lobby not found');
    if (stored.info.status !== 'waiting') throw new Error('Lobby already started');

    const playerIndex = stored.info.players.findIndex((p) => p.playerToken === playerToken);
    if (playerIndex === -1) throw new Error('Player not found');

    const removed = stored.info.players[playerIndex];
    stored.info.players.splice(playerIndex, 1);

    // Match the real backend: the host leaving deletes the lobby. There is no
    // host reassignment.
    if (removed.accountID === stored.info.hostAccountID || stored.info.players.length === 0) {
      store.delete(lobbyCode);
      notifyDirectory();
      return delay(cloneInfo(stored.info));
    }

    stored.info.hostAloneSince =
      stored.info.players.length === 1 ? nowISO() : null;
    notifyDirectory();

    return delay(cloneInfo(stored.info));
  },

  async kickPlayer(
    lobbyCode: string,
    playerToken: string,
    targetSlotIndex: number
  ): Promise<LobbyInfo> {
    const stored = store.get(lobbyCode);
    if (!stored) throw new Error('Lobby not found');
    if (stored.info.status !== 'waiting') throw new Error('Lobby already started');

    const caller = stored.info.players.find((p) => p.playerToken === playerToken);
    if (!caller || caller.accountID !== stored.info.hostAccountID) {
      throw new Error('Only the host can kick players');
    }

    const playerIndex = stored.info.players.findIndex((p) => p.slotIndex === targetSlotIndex);
    if (playerIndex === -1) throw new Error('Player not found');

    const target = stored.info.players[playerIndex];
    if (target.accountID === stored.info.hostAccountID) {
      throw new Error('Cannot kick the host');
    }

    stored.info.players.splice(playerIndex, 1);
    stored.info.hostAloneSince =
      stored.info.players.length === 1 ? nowISO() : null;
    notifyDirectory();

    return delay(cloneInfo(stored.info));
  },

  async pollLobby(lobbyCode: string, playerToken?: string): Promise<LobbyInfo> {
    const stored = store.get(lobbyCode);
    if (!stored) throw new Error('Lobby not found');

    if (playerToken) {
      const player = stored.info.players.find((p) => p.playerToken === playerToken);
      if (player) {
        player.lastPollAt = nowISO();
      }
    }

    return delay(cloneInfo(stored.info));
  },

  async startLobby(lobbyCode: string, playerToken: string): Promise<LobbyInfo> {
    const stored = store.get(lobbyCode);
    if (!stored) throw new Error('Lobby not found');
    if (stored.info.status !== 'waiting') throw new Error('Lobby already starting or started');

    const caller = stored.info.players.find((p) => p.playerToken === playerToken);
    if (!caller || caller.accountID !== stored.info.hostAccountID) {
      throw new Error('Only the host can start');
    }
    if (stored.info.players.length < stored.info.minPlayers) {
      throw new Error('Not enough players');
    }

    stored.info.status = 'starting';

    const config = stored.info.config;

    try {
      if (stored.info.draftType === 'burn') {
        const packsPerPlayer = (config.packsPerPlayer as number) ?? 3;
        const cardsPerPack = (config.cardsPerPack as number) ?? 15;
        const burnPayload: BurnCreateGameRequest = {
          cubeID: (config.cubeID as string) ?? 'mock-cube',
          players: stored.info.players.map((p) => ({
            name: p.displayName,
            accountID: p.accountID ?? crypto.randomUUID(),
            playerToken: p.playerToken,
          })),
          numberOfPacks: stored.info.players.length * packsPerPlayer,
          packsPerPlayer,
          cardsPerPack,
          cardsDraftedPerPack: (config.cardsDraftedPerPack as number) ?? 1,
          cardsBurnedPerPack: (config.cardsBurnedPerPack as number) ?? 1,
          remainderPolicy: config.remainderPolicy as BurnCreateGameRequest['remainderPolicy'],
        };
        const created = await mockBurnGameApi.createBurnGame(burnPayload);
        stored.info.gameID = created.gameID;
      } else {
        const gamePayload: GameCreationInfo = {
          gameID: crypto.randomUUID(),
          cubeID: (config.cubeID as string) ?? 'mock-cube',
          numberOfDoubleDraftPicksPerPlayer:
            stored.info.draftType === 'pyramid'
              ? ((config.numberOfDoubleDraftPicksPerPlayer as number) ?? 3)
              : 0,
          packsPerPlayer:
            stored.info.draftType === 'classic'
              ? ((config.packsPerPlayer as number) ?? 3)
              : undefined,
          cardsPerPack:
            stored.info.draftType === 'classic'
              ? ((config.cardsPerPack as number) ?? 15)
              : undefined,
          players: stored.info.players.map((p) => ({
            accountID: p.accountID ?? crypto.randomUUID(),
            name: p.displayName,
            playerToken: p.playerToken,
          })),
        };

        const created = await mockGameApi.createAndStartGame(gamePayload);
        stored.info.gameID = created.gameID;
      }
      stored.info.status = 'started';
      notifyDirectory();
    } catch {
      stored.info.status = 'waiting';
      throw new Error('Game creation failed: mock backend error');
    }

    return delay(cloneInfo(stored.info));
  },

  async listLobbies({
    draftType,
    availableOnly = false,
    limit = 100,
  }: {
    draftType?: string;
    availableOnly?: boolean;
    limit?: number;
  } = {}): Promise<LobbySummary[]> {
    const rows = Array.from(store.values())
      .filter((stored) => stored.info.status === 'waiting')
      .filter(
        (stored) =>
          !draftType ||
          draftType === 'all' ||
          stored.info.draftType === draftType.toLowerCase()
      )
      .filter(
        (stored) =>
          !availableOnly || stored.info.players.length < stored.info.maxPlayers
      )
      .sort((a, b) => b.createdAtMs - a.createdAtMs)
      .slice(0, Math.max(0, limit))
      .map(summaryFor);
    return delay(rows);
  },

  async createWsTicket(): Promise<WsTicketResponse> {
    throw new Error('WebSockets are not available in mock mode');
  },

  subscribeDirectory(listener: () => void): () => void {
    directoryListeners.add(listener);
    return () => directoryListeners.delete(listener);
  },
};
