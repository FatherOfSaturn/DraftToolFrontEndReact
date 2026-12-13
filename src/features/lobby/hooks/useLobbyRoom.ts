import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useToast } from '../../../shared/components/Toast';
import { useAuth } from '../../auth/AuthContext';
import { lobbyApi } from '../api/lobbyApi';
import type {
  CreateLobbyRequest,
  DraftType,
  JoinLobbyResponse,
  LobbyInfo,
} from '../model/lobbyTypes';
import { useLobbyConnection } from './useLobbyConnection';
import { useLobbyLeaveGuard } from './useLobbyLeaveGuard';
import {
  clearLobbySession,
  loadLobbySession,
  saveLobbySession,
} from '../lib/lobbySession';
import {
  ALREADY_IN_LOBBY_MESSAGE,
  accountIsSeatedInLobby,
  findMyPlayer,
  hasDuplicateAccount,
  isAlreadyInLobbyError,
} from '../lib/lobbyJoinGuard';
import { isPasskeyError, lobbyJoinErrorMessage } from '../lib/lobbyErrors';
import { fetchLobbyPreflight, type LobbyPreflightState } from '../lib/lobbyPreflight';

export interface JoinLobbyPromptState {
  /** True when the invite link points at a private lobby (or the join said so). */
  requiresPasskey: boolean;
  error: string | null;
}

export interface JoinPromptInput {
  displayName: string;
  passkey?: string;
}

export interface CreateLobbyInput {
  draftType: DraftType;
  config: Record<string, unknown>;
  hostDisplayName: string;
  minPlayers?: number;
  maxPlayers?: number;
  privateLobby?: boolean;
  passkey?: string;
}

interface UseLobbyRoomOptions {
  onEnterDraft: (gameID: string, playerName: string) => void;
}

/**
 * Shared lobby lifecycle used by all three setup pages: session resume,
 * auto-join links, private passkeys, realtime presence, start/leave/kick, and
 * navigation into the draft. Keeps the three format pages thin.
 */
export function useLobbyRoom({ onEnterDraft }: UseLobbyRoomOptions) {
  const { account, isLoading } = useAuth();
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();

  const initialCodeRef = useRef<string | null>(searchParams.get('lobby'));
  const initialSessionRef = useRef(
    initialCodeRef.current ? loadLobbySession(initialCodeRef.current) : null
  );

  const [lobbyCode, setLobbyCode] = useState<string | null>(initialCodeRef.current);
  const [playerToken, setPlayerToken] = useState<string | null>(
    initialSessionRef.current?.playerToken ?? null
  );
  const [mySlotIndex, setMySlotIndex] = useState<number | null>(
    initialSessionRef.current && initialSessionRef.current.slotIndex >= 0
      ? initialSessionRef.current.slotIndex
      : null
  );
  const [myName, setMyName] = useState(initialSessionRef.current?.displayName ?? '');
  const [isHost, setIsHost] = useState(initialSessionRef.current?.isHost ?? false);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [joinConflict, setJoinConflict] = useState(false);
  const [joinPrompt, setJoinPrompt] = useState<JoinLobbyPromptState | null>(null);
  // The invite lookup result, tagged with the lobby code it belongs to so a
  // stale response (or a new invite) can never decide for the wrong lobby.
  const [preflightResult, setPreflightResult] = useState<
    { code: string; state: LobbyPreflightState } | null
  >(null);
  const [isJoining, setIsJoining] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const markLeftRef = useRef<() => void>(() => {});
  const [refreshKey, setRefreshKey] = useState(0);
  const joinedAttemptRef = useRef(false);
  const joiningAttemptRef = useRef(false);
  const preflightLobby =
    preflightResult?.code === lobbyCode ? preflightResult.state.lobby : null;

  const resetLobbyState = useCallback(() => {
    clearLobbySession();
    setLobbyCode(null);
    setPlayerToken(null);
    setMySlotIndex(null);
    setMyName('');
    setIsHost(false);
    setActionError(null);
    // The next invite should get a fresh snapshot, so a lobby that filled up
    // while the prompt was open is re-checked rather than shown as joinable.
    setRefreshKey((key) => key + 1);
  }, []);

  const applyJoinResult = useCallback(
    (
      result: JoinLobbyResponse,
      joinedName: string,
      forceHost: boolean,
      accountID: string | null
    ) => {
      const players = result.lobby.players;
      const myPlayer =
        (accountID ? players.find((player) => player.accountID === accountID) : undefined) ??
        players.find((player) => player.displayName === joinedName) ??
        [...players].sort((a, b) => b.slotIndex - a.slotIndex)[0];

      const slotIndex = myPlayer?.slotIndex ?? 0;
      const displayName = myPlayer?.displayName ?? joinedName;

      sessionStorage.setItem('lobby_player_token', result.playerToken);
      saveLobbySession({
        lobbyCode: result.lobby.lobbyCode,
        playerToken: result.playerToken,
        slotIndex,
        displayName,
        isHost: forceHost || myPlayer?.accountID === result.lobby.hostAccountID,
      });

      setLobbyCode(result.lobby.lobbyCode);
      setPlayerToken(result.playerToken);
      setMySlotIndex(slotIndex);
      setMyName(displayName);
      setIsHost(forceHost || myPlayer?.accountID === result.lobby.hostAccountID);
      setJoinError(null);
      setJoinConflict(false);
      setJoinPrompt(null);
      setActionError(null);
    },
    []
  );

  const performJoin = useCallback(
    async (code: string, displayName: string, passkey?: string) => {
      const accountID = account?.accountID ?? null;
      setJoinError(null);
      setJoinConflict(false);

      // Fail loudly instead of adopting an existing seat: sharing a token
      // between sessions lets one tab's leave guard remove the real host.
      if (accountID && (await accountIsSeatedInLobby(code, accountID))) {
        throw new Error(ALREADY_IN_LOBBY_MESSAGE);
      }

      const result = await lobbyApi.joinLobby(code, {
        accountID,
        displayName,
        passkey,
      });

      if (hasDuplicateAccount(result.lobby, accountID)) {
        try {
          await lobbyApi.leaveLobby(code, result.playerToken);
        } catch {
          // Best-effort cleanup for a non-deduping backend.
        }
        throw new Error(ALREADY_IN_LOBBY_MESSAGE);
      }

      applyJoinResult(result, displayName, false, accountID);
    },
    [account?.accountID, applyJoinResult]
  );

  const failAlreadyInLobby = useCallback(() => {
    setJoinError(ALREADY_IN_LOBBY_MESSAGE);
    setJoinConflict(true);
    setJoinPrompt(null);
    showToast(ALREADY_IN_LOBBY_MESSAGE);
    resetLobbyState();
  }, [resetLobbyState, showToast]);

  const connection = useLobbyConnection({
    lobbyCode,
    playerToken,
    enabled: !!lobbyCode && !!playerToken,
    onClosed: (message) => {
      markLeftRef.current();
      // The next invite needs a fresh snapshot: this lobby is gone now.
      joinedAttemptRef.current = false;
      joiningAttemptRef.current = false;
      setPreflightResult(null);
      resetLobbyState();
      showToast(message || 'Lobby closed');
    },
    onRemoved: (message) => {
      markLeftRef.current();
      joinedAttemptRef.current = false;
      joiningAttemptRef.current = false;
      setPreflightResult(null);
      resetLobbyState();
      showToast(message || 'You were removed from the lobby');
    },
  });

  const currentLobby =
    connection.lobby && connection.lobby.lobbyCode === lobbyCode ? connection.lobby : null;

  const { markLeft } = useLobbyLeaveGuard(
    lobbyCode,
    playerToken,
    currentLobby?.status ?? null
  );
  markLeftRef.current = markLeft;

  // Navigate when the host starts the draft. status/gameID arrive over the
  // socket (or the polling fallback).
  useEffect(() => {
    if (currentLobby?.status === 'started' && currentLobby.gameID && myName) {
      const gameID: string = currentLobby.gameID;
      onEnterDraft(gameID, myName);
    }
  }, [currentLobby?.status, currentLobby?.gameID, myName, onEnterDraft]);

  // Recover slot/name/host role after a reload. The join response normally
  // supplies these; this only covers a restored session.
  useEffect(() => {
    if (!currentLobby || mySlotIndex !== null || !playerToken || !lobbyCode) return;
    const me = findMyPlayer(currentLobby, {
      accountID: account?.accountID ?? null,
      playerToken,
      slotIndex: mySlotIndex,
      displayName: myName,
    });
    if (!me) return;

    setMySlotIndex(me.slotIndex);
    setMyName(me.displayName);
    setIsHost(me.accountID === currentLobby.hostAccountID);
    saveLobbySession({
      lobbyCode,
      playerToken,
      slotIndex: me.slotIndex,
      displayName: me.displayName,
      isHost: me.accountID === currentLobby.hostAccountID,
    });
  }, [currentLobby, mySlotIndex, playerToken, lobbyCode, account?.accountID, myName]);

  // Load the public lobby once for invite links. This decides whether the first
  // prompt needs a passkey and stops dead/full lobbies before the player types a
  // name. A failed lookup never blocks a join attempt, so a working lobby is
  // never stuck behind a preflight quirk.
  useEffect(() => {
    const code = lobbyCode;
    if (!code || playerToken) return;

    let cancelled = false;
    // Both the loading and resolved states are thrown away from user-visible
    // state; the decided prompt is the single visible result.
    fetchLobbyPreflight(code)
      .then((state) => {
        if (!cancelled) setPreflightResult({ code, state });
      })
      .catch(() => {
        if (!cancelled) {
          setPreflightResult({
            code,
            state: {
              lobby: null,
              issue: null,
              error: 'Could not check this lobby link.',
            },
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [lobbyCode, playerToken, refreshKey]);

  // The auto-join decision waits for the lookup result and then acts once.
  useEffect(() => {
    if (!preflightResult || preflightResult.code !== lobbyCode) return;
    const code = lobbyCode;
    const { state } = preflightResult;
    if (!code || playerToken || isLoading) return;
    if (joinedAttemptRef.current || joiningAttemptRef.current) return;

    if (state.issue) {
      joinedAttemptRef.current = true;
      setJoinError(state.error);
      setJoinConflict(false);
      return;
    }

    // A failed lookup still allows the join attempt; the join error decides.

    if (!account) {
      joinedAttemptRef.current = true;
      setJoinPrompt({
        requiresPasskey: state.lobby?.privateLobby === true,
        error: null,
      });
      return;
    }

    const accountName = (account.displayName || account.email || '').trim();
    joiningAttemptRef.current = true;

    void performJoin(code, accountName)
      .catch((err: unknown) => {
        const raw = err instanceof Error ? err.message : String(err);
        const conflict = isAlreadyInLobbyError(raw);
        const message = conflict
          ? ALREADY_IN_LOBBY_MESSAGE
          : lobbyJoinErrorMessage(err, {
              privateLobby: state.lobby?.privateLobby === true,
            });

        setJoinError(message);
        setJoinConflict(conflict);

        if (conflict) {
          failAlreadyInLobby();
          return;
        }

        if (isPasskeyError(err)) {
          setJoinPrompt({ requiresPasskey: true, error: message });
          return;
        }

        showToast(message);
        resetLobbyState();
      })
      .finally(() => {
        joiningAttemptRef.current = false;
      });
  }, [
    preflightResult,
    lobbyCode,
    playerToken,
    isLoading,
    account,
    performJoin,
    failAlreadyInLobby,
    resetLobbyState,
    showToast,
  ]);

  // The polling fallback has no presence/removed event, so inspect the roster
  // it returns. WebSocket clients get the explicit lobby.removed event instead.
  useEffect(() => {
    if (
      connection.mode !== 'polling' ||
      !lobbyCode ||
      !playerToken ||
      !currentLobby ||
      currentLobby.status !== 'waiting'
    ) {
      return;
    }

    const stillThere = findMyPlayer(currentLobby, {
      accountID: account?.accountID ?? null,
      playerToken,
      slotIndex: mySlotIndex,
      displayName: myName,
    });
    if (stillThere) return;

    markLeft();
    resetLobbyState();
    showToast('You were removed from the lobby');
  }, [
    connection.mode,
    lobbyCode,
    playerToken,
    currentLobby,
    mySlotIndex,
    myName,
    account?.accountID,
    markLeft,
    resetLobbyState,
    showToast,
  ]);

  async function createLobby(input: CreateLobbyInput): Promise<LobbyInfo> {
    const hostAccountID = account?.accountID ?? null;
    const request: CreateLobbyRequest = {
      draftType: input.draftType,
      config: input.config,
      ...(hostAccountID ? { hostAccountID } : {}),
      hostDisplayName: input.hostDisplayName,
      minPlayers: input.minPlayers,
      maxPlayers: input.maxPlayers,
      privateLobby: input.privateLobby,
      passkey: input.passkey,
    };
    const result = await lobbyApi.createLobby(request);
    applyJoinResult(result, input.hostDisplayName, true, account?.accountID ?? null);
    return result.lobby;
  }

  async function submitJoinPrompt(input: JoinPromptInput): Promise<void> {
    if (!lobbyCode) return;

    setIsJoining(true);
    setJoinError(null);
    setJoinConflict(false);
    setJoinPrompt((previous) => (previous ? { ...previous, error: null } : previous));

    try {
      await performJoin(lobbyCode, input.displayName.trim(), input.passkey?.trim() || undefined);
    } catch (err) {
      const raw = err instanceof Error ? err.message : String(err);
      const conflict = isAlreadyInLobbyError(raw);
      const passkey = isPasskeyError(err);
      const message = conflict
        ? ALREADY_IN_LOBBY_MESSAGE
        : lobbyJoinErrorMessage(err, {
            privateLobby:
              Boolean(input.passkey?.trim()) || preflightLobby?.privateLobby === true,
          });

      setJoinError(message);
      setJoinConflict(conflict);
      if (conflict) {
        failAlreadyInLobby();
        return;
      }

      setJoinPrompt((previous) =>
        previous
          ? {
              requiresPasskey:
                previous.requiresPasskey || passkey || preflightLobby?.privateLobby === true,
              error: message,
            }
          : previous
      );
    } finally {
      setIsJoining(false);
    }
  }

  function cancelJoinPrompt(): void {
    // Back to the plain setup form: drop the invite prompt without deleting a
    // lobby we never joined, and forget the invite so it is not re-offered.
    joinedAttemptRef.current = true;
    joiningAttemptRef.current = false;
    setJoinPrompt(null);
    setJoinError(null);
    setJoinConflict(false);
    setPreflightResult(null);
  }

  async function startGame(): Promise<void> {
    if (!lobbyCode || !playerToken) return;
    setIsStarting(true);
    setActionError(null);
    try {
      const result = await lobbyApi.startLobby(lobbyCode, playerToken);
      if (result.status === 'started' && result.gameID && myName) {
        onEnterDraft(result.gameID, myName);
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not start the draft');
    } finally {
      setIsStarting(false);
    }
  }

  async function leaveLobby(): Promise<void> {
    if (!lobbyCode) return;
    markLeft();
    if (playerToken) {
      try {
        await lobbyApi.leaveLobby(lobbyCode, playerToken);
      } catch {
        // The lobby may already be gone.
      }
    }
    joinedAttemptRef.current = false;
    joiningAttemptRef.current = false;
    setJoinPrompt(null);
    // Re-check the invite on an explicit exit: the lobby may have filled up or
    // started while the prompt was open.
    setPreflightResult(null);
    resetLobbyState();
  }

  async function kickPlayer(targetSlotIndex: number): Promise<void> {
    if (!lobbyCode || !playerToken) return;
    setActionError(null);
    try {
      await lobbyApi.kickPlayer(lobbyCode, playerToken, targetSlotIndex);
      showToast('Player removed from lobby');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not remove that player';
      setActionError(message);
      showToast(message);
    }
  }

  const resolvedHostSlotIndex =
    connection.hostSlotIndex ??
    currentLobby?.players.find((player) => player.accountID === currentLobby.hostAccountID)
      ?.slotIndex ??
    // Guest hosts use a server-side marker for hostAccountID, so fall back to
    // the seat we already know is the host from create/session.
    (isHost ? mySlotIndex : null);

  const resolvedIsHost =
    resolvedHostSlotIndex !== null && mySlotIndex !== null
      ? resolvedHostSlotIndex === mySlotIndex
      : isHost;

  return {
    account,
    accountDisplayName: (account?.displayName || account?.email || '').trim(),
    inLobby: !!lobbyCode && !!playerToken,
    lobbyCode,
    playerToken,
    currentLobby,
    mySlotIndex,
    myName,
    isHost: resolvedIsHost,
    hostSlotIndex: resolvedHostSlotIndex,
    onlineSlots: connection.onlineSlots,
    connectionMode: connection.mode,
    connectionError: connection.error,
    joinError,
    joinConflict,
    joinPrompt,
    /** The invite lobby could not be joined (missing/started/full). */
    inviteBlocked: Boolean(
      lobbyCode &&
        !playerToken &&
        !joinPrompt &&
        !isJoining &&
        !isLoading &&
        preflightResult?.code === lobbyCode &&
        preflightResult.state.issue !== null
    ),
    inviteError: preflightResult?.code === lobbyCode ? preflightResult.state.error : null,
    isJoining,
    isStarting,
    actionError,
    createLobby,
    submitJoinPrompt,
    cancelJoinPrompt,
    startGame,
    leaveLobby,
    kickPlayer,
    resetLobbyState,
  };
}
