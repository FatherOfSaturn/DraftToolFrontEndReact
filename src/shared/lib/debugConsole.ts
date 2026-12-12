const STORAGE_KEY = 'drafttool.eruda';

let initialization: Promise<void> | null = null;
let networkLoggingInstalled = false;
let webSocketLoggingInstalled = false;

const MAX_LOG_BODY = 2000;

function redactURL(url: string): string {
  return url.replace(/([?&](?:ticket|token|access_token)=)[^&]*/gi, '$1<redacted>');
}

function redactBody(text: string): string {
  return text
    .replace(
      /("(?:playerToken|passkey|token|idToken|authorization)"\s*:\s*)"[^"]*"/gi,
      '$1"<redacted>"'
    )
    .replace(/Bearer\s+[A-Za-z0-9._~-]+/g, 'Bearer <redacted>');
}

function trimForLog(text: string): string {
  return text.length > MAX_LOG_BODY ? `${text.slice(0, MAX_LOG_BODY)}…` : text;
}

function readRequestBody(body: RequestInit['body']): string {
  if (typeof body === 'string') return body;
  if (body instanceof URLSearchParams) return body.toString();
  return '';
}

/**
 * Eruda already has a Network panel, but its detail view is hard to use on a
 * small phone. Also log request/response summaries to the console so they can
 * be read without tapping a request row. Credentials are redacted.
 */
function installNetworkLogging(): void {
  if (networkLoggingInstalled) return;
  networkLoggingInstalled = true;

  const originalFetch = window.fetch.bind(window);
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const request = input instanceof Request ? input : null;
    const url = request ? request.url : input.toString();
    const method = (init?.method ?? request?.method ?? 'GET').toUpperCase();
    const started = performance.now();

    try {
      const response = await originalFetch(input, init);
      const elapsed = Math.round(performance.now() - started);

      const lines = [
        `[api] ${method} ${redactURL(url)} -> ${response.status} ${response.statusText} (${elapsed} ms)`,
      ];

      const requestBody = readRequestBody(init?.body);
      if (requestBody) {
        lines.push(`Request: ${trimForLog(redactBody(requestBody))}`);
      }

      const contentType = response.headers.get('content-type') ?? '';
      if (/json|text|xml|javascript/i.test(contentType)) {
        const responseBody = await response.clone().text();
        if (responseBody) {
          lines.push(`Response: ${trimForLog(redactBody(responseBody))}`);
        }
      }

      // Log HTTP failures at error level so they are visible even when the
      // Eruda console is filtered to errors.
      if (response.ok) {
        console.info(lines.join('\n'));
      } else {
        console.error(lines.join('\n'));
      }
      return response;
    } catch (error) {
      const elapsed = Math.round(performance.now() - started);
      console.error(
        `[api] ${method} ${redactURL(url)} failed after ${elapsed} ms: ${
          error instanceof Error ? error.message : String(error)
        }`
      );
      throw error;
    }
  };
}

function installWebSocketLogging(): void {
  if (webSocketLoggingInstalled) return;
  webSocketLoggingInstalled = true;

  const NativeWebSocket = window.WebSocket;

  function DebugWebSocket(url: string | URL, protocols?: string | string[]) {
    const socket = new NativeWebSocket(url, protocols);
    const safeURL = redactURL(String(url));

    socket.addEventListener('open', () => {
      console.info(`[ws] open ${safeURL}`);
    });
    socket.addEventListener('error', () => {
      // The browser deliberately hides the HTTP status of a failed handshake.
      console.error(
        `[ws] error ${safeURL}. A 403 on a lobby socket usually means the backend ` +
          'WebSocket allowed-origins list does not include this page origin.'
      );
    });
    socket.addEventListener('close', (event) => {
      const reason = event.reason ? ` reason="${event.reason}"` : '';
      const level = event.wasClean ? 'info' : 'error';
      console[level](`[ws] closed ${safeURL} code=${event.code}${reason}`);
    });

    return socket;
  }

  DebugWebSocket.prototype = NativeWebSocket.prototype;
  Object.setPrototypeOf(DebugWebSocket, NativeWebSocket);
  window.WebSocket = DebugWebSocket as unknown as typeof WebSocket;
}

function parseFlag(value: string | null): boolean | null {
  if (value === null) return null;
  const normalized = value.trim().toLowerCase();
  if (normalized === '' || normalized === '1' || normalized === 'true' || normalized === 'on') {
    return true;
  }
  if (normalized === '0' || normalized === 'false' || normalized === 'off') {
    return false;
  }
  return null;
}

/**
 * Eruda is opt-in so it never appears for normal users and its bundle is only
 * downloaded when requested:
 *
 *   ?eruda=1   enable and remember for this browser
 *   ?eruda=0   disable and forget
 *
 * The remembered flag keeps the console available after a hard reload or a
 * direct visit to another route that drops the query string.
 */
export function shouldEnableDebugConsole(search = window.location.search): boolean {
  const requested = parseFlag(new URLSearchParams(search).get('eruda'));

  try {
    if (requested === true) {
      window.localStorage.setItem(STORAGE_KEY, '1');
      return true;
    }
    if (requested === false) {
      window.localStorage.removeItem(STORAGE_KEY);
      return false;
    }
    return window.localStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    // Storage can be unavailable (private mode, blocked cookies); fall back to
    // the query string so the console still works for the current page load.
    return requested === true;
  }
}

/** Loads and initializes Eruda when the debug flag is active. */
export async function initDebugConsole(search = window.location.search): Promise<void> {
  if (!shouldEnableDebugConsole(search)) return;
  if (initialization) return initialization;

  initialization = import('eruda').then(({ default: eruda }) => {
    eruda.init();
    installNetworkLogging();
    installWebSocketLogging();
    console.info('[debug] Eruda debug console enabled. Use ?eruda=0 to disable.');
  });

  try {
    await initialization;
  } catch (error) {
    // Never let a debug tool break the app. Allow a later call to retry.
    initialization = null;
    console.error('Failed to initialize the Eruda debug console.', error);
  }
}
