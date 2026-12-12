const STORAGE_KEY = 'drafttool.eruda';

let initialization: Promise<void> | null = null;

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
  });

  try {
    await initialization;
  } catch (error) {
    // Never let a debug tool break the app. Allow a later call to retry.
    initialization = null;
    console.error('Failed to initialize the Eruda debug console.', error);
  }
}
