import { useEffect, useRef, useState } from 'react';
import { ApiError } from '../../../shared/api/httpClient';
import { env } from '../../../config/env';
import { buildWebSocketUrl, requestWsTicket } from '../api/lobbySocketApi';
import type { LobbyInfo } from '../model/lobbyTypes';
import type { LobbyConnectionMode } from '../model/lobbyRealtimeTypes';
import {
  parseLobbyEvent,
  reconnectDelay,
} from '../model/lobbyRealtime';
import { useLobbyPoller } from './useLobbyPoller';

export interface UseLobbyConnectionOptions {
  lobbyCode: string | null;
  playerToken: string | null;
  enabled?: boolean;
  onClosed?: (message?: string) => void;
  onRemoved?: (message?: string) => void;
}

export interface UseLobbyConnectionResult {
  lobby: LobbyInfo | null;
  hostSlotIndex: number | null;
  /** Slots with a live socket. Null when using the REST polling fallback. */
  onlineSlots: number[] | null;
  mode: LobbyConnectionMode;
  error: string | null;
  loading: boolean;
}

/**
 * Owns one lobby's realtime state. WebSocket is the primary transport; REST
 * polling is the documented fallback when the socket cannot be opened (for
 * example when a dev origin is not allowed) or in mock mode.
 */
export function useLobbyConnection({
  lobbyCode,
  playerToken,
  enabled = true,
  onClosed,
  onRemoved,
}: UseLobbyConnectionOptions): UseLobbyConnectionResult {
  const [wsLobby, setWsLobby] = useState<LobbyInfo | null>(null);
  const [hostSlotIndex, setHostSlotIndex] = useState<number | null>(null);
  const [onlineSlots, setOnlineSlots] = useState<number[] | null>(null);
  const [mode, setMode] = useState<LobbyConnectionMode>('connecting');
  const [wsError, setWsError] = useState<string | null>(null);
  const [useFallback, setUseFallback] = useState(env.useMockGameApi);

  const callbacksRef = useRef({ onClosed, onRemoved });
  callbacksRef.current = { onClosed, onRemoved };

  // Reset transport state when the room changes. Fallback stays enabled until a
  // live snapshot proves the socket works.
  useEffect(() => {
    setWsLobby(null);
    setHostSlotIndex(null);
    setOnlineSlots(null);
    setWsError(null);
    setUseFallback(env.useMockGameApi);
    setMode(enabled && lobbyCode && playerToken ? 'connecting' : 'closed');
  }, [lobbyCode, playerToken, enabled]);

  const pollingEnabled =
    Boolean(enabled && lobbyCode && playerToken) && (env.useMockGameApi || useFallback);

  const poller = useLobbyPoller({
    lobbyCode: pollingEnabled ? lobbyCode : null,
    playerToken,
    intervalMs: 3000,
    enabled: pollingEnabled,
  });

  useEffect(() => {
    if (!enabled || !lobbyCode || !playerToken || env.useMockGameApi) return;

    let cancelled = false;
    let stopped = false;
    let socket: WebSocket | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let attempt = 0;
    let sawSnapshot = false;
    let authRetried = false;
    let pollingFallback = false;

    function clearReconnect() {
      if (reconnectTimer !== null) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
    }

    function scheduleReconnect() {
      if (cancelled || stopped) return;
      clearReconnect();
      const delay = reconnectDelay(attempt);
      attempt += 1;
      reconnectTimer = setTimeout(connect, delay);
    }

    function enablePollingFallback() {
      if (pollingFallback) return;
      pollingFallback = true;
      setUseFallback(true);
    }

    async function connect() {
      if (cancelled || stopped) return;
      setMode('connecting');
      try {
        const ticket = await requestWsTicket(lobbyCode!, playerToken!);
        if (cancelled || stopped) return;

        const ws = new WebSocket(buildWebSocketUrl(ticket.websocketPath));
        socket = ws;

        ws.onmessage = (message) => {
          if (cancelled || stopped) return;
          let payload: unknown;
          try {
            payload = JSON.parse(String(message.data));
          } catch {
            return;
          }
          const event = parseLobbyEvent(payload);
          if (!event) return;

          switch (event.type) {
            case 'lobby.snapshot':
            case 'lobby.updated':
              if (event.lobby) {
                setWsLobby(event.lobby);
                setHostSlotIndex(event.hostSlotIndex);
                setOnlineSlots(event.onlineSlots);
                setWsError(null);
                setMode('live');
                sawSnapshot = true;
                attempt = 0;
                authRetried = false;
                if (pollingFallback) {
                  pollingFallback = false;
                  setUseFallback(false);
                }
              }
              break;
            case 'lobby.presence':
              setOnlineSlots(event.onlineSlots);
              if (event.hostSlotIndex !== null) {
                setHostSlotIndex(event.hostSlotIndex);
              }
              break;
            case 'lobby.closed':
              stopped = true;
              setWsLobby(null);
              setMode('closed');
              callbacksRef.current.onClosed?.(event.message);
              break;
            case 'lobby.removed':
              stopped = true;
              setWsLobby(null);
              setMode('closed');
              callbacksRef.current.onRemoved?.(event.message);
              break;
            case 'error':
              setWsError(event.message ?? 'Lobby connection error');
              break;
          }
        };

        ws.onclose = (closeEvent) => {
          socket = null;
          if (cancelled || stopped) return;

          if (closeEvent.code === 4003) {
            stopped = true;
            setMode('closed');
            callbacksRef.current.onRemoved?.('You were removed from the lobby');
            return;
          }
          if (closeEvent.code === 4004) {
            stopped = true;
            setMode('closed');
            callbacksRef.current.onClosed?.(closeEvent.reason || 'Lobby closed');
            return;
          }
          if (closeEvent.code === 1000) {
            setMode('closed');
            return;
          }

          if (closeEvent.code === 4001 && !authRetried) {
            authRetried = true;
            attempt = 0;
            scheduleReconnect();
            return;
          }

          setMode('connecting');
          if (!sawSnapshot || attempt >= 1) {
            enablePollingFallback();
            setWsError('Live updates unavailable — using polling.');
          }
          scheduleReconnect();
        };
      } catch (err) {
        if (cancelled || stopped) return;

        const status = err instanceof ApiError ? err.status : null;
        if (status === 404) {
          stopped = true;
          setMode('closed');
          callbacksRef.current.onClosed?.('Lobby closed');
          return;
        }
        if (status === 403) {
          stopped = true;
          setMode('closed');
          callbacksRef.current.onRemoved?.('You are no longer in this lobby');
          return;
        }

        setWsError(err instanceof Error ? err.message : 'Lobby connection failed');
        enablePollingFallback();
        scheduleReconnect();
      }
    }

    connect();

    return () => {
      cancelled = true;
      clearReconnect();
      if (socket && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)) {
        socket.close(1000, 'Client closed');
      }
      socket = null;
    };
  }, [enabled, lobbyCode, playerToken]);

  const fallbackActive = env.useMockGameApi || useFallback;

  // The polling fallback has no closed event. Treat a 404/not-found poll as the
  // equivalent of lobby.closed so the session is cleared instead of silently
  // falling back to the setup form with a dead token.
  useEffect(() => {
    if (!fallbackActive || !lobbyCode || !playerToken || !poller.error) return;
    if (/404|not found|lobby closed/i.test(poller.error)) {
      callbacksRef.current.onClosed?.('Lobby closed');
    }
  }, [fallbackActive, lobbyCode, playerToken, poller.error]);

  const polledLobby =
    poller.lobby && poller.lobby.lobbyCode === lobbyCode ? poller.lobby : null;
  const lobby = fallbackActive ? polledLobby : wsLobby;

  return {
    lobby,
    hostSlotIndex: fallbackActive ? null : hostSlotIndex,
    onlineSlots: fallbackActive ? null : onlineSlots,
    mode: fallbackActive ? 'polling' : mode,
    error: fallbackActive ? poller.error : wsError,
    loading: !lobby && !poller.error && (mode === 'connecting' || pollingEnabled),
  };
}
