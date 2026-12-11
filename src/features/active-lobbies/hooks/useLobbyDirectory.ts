import { useCallback, useEffect, useRef, useState } from 'react';
import { env } from '../../../config/env';
import { lobbyApi } from '../../lobby/api/lobbyApi';
import { buildWebSocketUrl } from '../../lobby/api/lobbySocketApi';
import type { LobbySummary } from '../../lobby/model/lobbyTypes';
import type { LobbyDirectoryMode } from '../../lobby/model/lobbyRealtimeTypes';
import {
  applyDirectoryEvent,
  parseDirectoryEvent,
  reconnectDelay,
} from '../../lobby/model/lobbyRealtime';

const POLL_INTERVAL_MS = 15_000;

export interface UseLobbyDirectoryResult {
  lobbies: LobbySummary[];
  mode: LobbyDirectoryMode;
  error: string | null;
  loading: boolean;
  refresh: () => Promise<void>;
}

/**
 * Public lobby directory. REST provides the initial snapshot; `/ws/lobbies`
 * keeps it live. If the socket cannot be used, the hook falls back to a slow
 * REST refresh so the browser still works on restrictive origins.
 */
export function useLobbyDirectory(): UseLobbyDirectoryResult {
  const [lobbiesByCode, setLobbiesByCode] = useState<Map<string, LobbySummary>>(
    () => new Map()
  );
  const [mode, setMode] = useState<LobbyDirectoryMode>('connecting');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const mountedRef = useRef(true);
  const liveSnapshotRef = useRef(false);

  const refresh = useCallback(async () => {
    const liveAtStart = liveSnapshotRef.current;
    try {
      const summaries = await lobbyApi.listLobbies({ limit: 100 });
      if (!mountedRef.current) return;
      // A WebSocket snapshot may land while the initial REST request is in
      // flight. Do not replace that newer snapshot with the stale response.
      if (!liveAtStart && liveSnapshotRef.current) return;
      setLobbiesByCode(new Map(summaries.map((lobby) => [lobby.lobbyCode, lobby])));
      setError(null);
      setLoading(false);
      if (env.useMockGameApi) setMode('live');
    } catch (err) {
      if (!mountedRef.current) return;
      setError(err instanceof Error ? err.message : 'Could not load lobbies');
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    void refresh();
    return () => {
      mountedRef.current = false;
    };
  }, [refresh]);

  useEffect(() => {
    if (env.useMockGameApi) {
      const unsubscribe = lobbyApi.subscribeDirectory(() => {
        void refresh();
      });
      return unsubscribe;
    }

    let cancelled = false;
    let stopped = false;
    let socket: WebSocket | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let pollTimer: ReturnType<typeof setInterval> | null = null;
    let attempt = 0;
    let sawSnapshot = false;

    function clearReconnect() {
      if (reconnectTimer !== null) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
    }

    function clearPolling() {
      if (pollTimer !== null) {
        clearInterval(pollTimer);
        pollTimer = null;
      }
    }

    function enablePolling() {
      if (pollTimer !== null) return;
      setMode('polling');
      pollTimer = setInterval(() => {
        void refresh();
      }, POLL_INTERVAL_MS);
    }

    function scheduleReconnect() {
      if (cancelled || stopped) return;
      clearReconnect();
      const delay = reconnectDelay(attempt);
      attempt += 1;
      reconnectTimer = setTimeout(connect, delay);
    }

    function connect() {
      if (cancelled || stopped) return;
      setMode((current) => (current === 'live' ? current : 'connecting'));

      let ws: WebSocket;
      try {
        ws = new WebSocket(buildWebSocketUrl('/ws/lobbies'));
      } catch {
        enablePolling();
        scheduleReconnect();
        return;
      }
      socket = ws;

      ws.onmessage = (message) => {
        if (cancelled || stopped) return;
        let payload: unknown;
        try {
          payload = JSON.parse(String(message.data));
        } catch {
          return;
        }
        const event = parseDirectoryEvent(payload);
        if (!event) return;

        setLobbiesByCode((current) => applyDirectoryEvent(current, event));
        if (event.type === 'lobby.directory.snapshot') {
          sawSnapshot = true;
          liveSnapshotRef.current = true;
          attempt = 0;
          clearPolling();
          setMode('live');
          setError(null);
          setLoading(false);
        }
      };

      ws.onopen = () => {
        setError(null);
      };

      ws.onclose = () => {
        socket = null;
        if (cancelled || stopped) return;
        setMode((current) => (current === 'polling' ? current : 'connecting'));
        if (!sawSnapshot || attempt >= 1) {
          enablePolling();
          setError('Live lobby updates unavailable — refreshing periodically.');
        }
        scheduleReconnect();
      };
    }

    connect();

    return () => {
      cancelled = true;
      stopped = true;
      clearReconnect();
      clearPolling();
      if (socket && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)) {
        socket.close(1000, 'Client closed');
      }
      socket = null;
    };
  }, [refresh]);

  return {
    lobbies: Array.from(lobbiesByCode.values()),
    mode,
    error,
    loading,
    refresh,
  };
}
