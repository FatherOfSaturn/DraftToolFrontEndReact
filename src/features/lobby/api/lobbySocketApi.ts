import { env } from '../../../config/env';
import { requestJson } from '../../../shared/api/httpClient';
import type { WsTicketResponse } from '../model/lobbyTypes';

const segment = encodeURIComponent;

/**
 * Issues a single-use WebSocket ticket. Every connect/reconnect must request a
 * fresh ticket; they expire after ~30 seconds and cannot be replayed.
 */
export function requestWsTicket(
  lobbyCode: string,
  playerToken: string
): Promise<WsTicketResponse> {
  return requestJson<WsTicketResponse>(`/lobby/${segment(lobbyCode)}/ws-ticket`, {
    method: 'POST',
    body: JSON.stringify({ playerToken }),
  });
}

/**
 * Builds the absolute WebSocket URL for a relative `websocketPath` returned by
 * the ticket endpoint.
 *
 * Defaults to the page origin so the Vite dev proxy (or a production reverse
 * proxy) can forward `/ws` to the API. Set `VITE_WS_BASE_URL` when the API is
 * on a separate origin that is not reverse-proxied.
 */
export function buildWebSocketUrl(websocketPath: string): string {
  const configured = env.wsBaseUrl.trim();
  const base = configured || window.location.origin;
  const url = new URL(websocketPath, base.endsWith('/') ? base : `${base}/`);

  if (url.protocol === 'https:') {
    url.protocol = 'wss:';
  } else if (url.protocol === 'http:') {
    url.protocol = 'ws:';
  }
  return url.toString();
}
