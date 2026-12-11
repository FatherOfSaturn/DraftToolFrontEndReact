import { env } from '../../../config/env';
import { requestJson } from '../../../shared/api/httpClient';

/** Cube metadata resolved by the backend's CubeCobra lookup endpoint. */
export interface CubeInfo {
  cubeID: string;
  cubeName: string;
  /** Mainboard card count, used to validate draft sizes before creating a lobby. */
  cardCount: number;
}

interface RawCubeInfo {
  cubeID?: unknown;
  cubeName?: unknown;
  cardCount?: unknown;
}

const USE_MOCK = env.useMockGameApi;

/**
 * Successful lookups are cached for the session so typing a cube ID back and
 * forth does not spend the backend's CubeCobra rate limit on repeat requests.
 * Errors are never cached, so a transient failure can be retried by editing the
 * field.
 */
const cubeCache = new Map<string, CubeInfo>();

const MOCK_CUBES: Record<string, { cubeName: string; cardCount: number }> = {
  'pyramid-starter-cube': { cubeName: 'Pyramid Starter Cube', cardCount: 360 },
  'innistrad-remastered': { cubeName: 'Innistrad Remastered', cardCount: 540 },
  'vintage-powered': { cubeName: 'Vintage Powered Cube', cardCount: 540 },
  'khans-remastered': { cubeName: 'Khans Remastered', cardCount: 360 },
  'pauper-arena': { cubeName: 'Pauper Arena', cardCount: 360 },
};

function titleCaseCubeID(cubeID: string): string {
  return cubeID
    .split(/[-_.\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function normalizeCube(raw: RawCubeInfo, fallbackID: string): CubeInfo {
  const cubeID =
    typeof raw.cubeID === 'string' && raw.cubeID.trim() ? raw.cubeID.trim() : fallbackID;
  const cubeName =
    typeof raw.cubeName === 'string' && raw.cubeName.trim() ? raw.cubeName.trim() : cubeID;
  const cardCount = Number(raw.cardCount);

  if (!Number.isFinite(cardCount) || cardCount < 1) {
    throw new Error('The cube lookup returned an invalid card count.');
  }

  return { cubeID, cubeName, cardCount: Math.floor(cardCount) };
}

async function mockLookupCube(cubeID: string): Promise<CubeInfo> {
  await new Promise((resolve) => setTimeout(resolve, 300));
  const known = MOCK_CUBES[cubeID.toLowerCase()];
  return {
    cubeID,
    cubeName: known?.cubeName ?? titleCaseCubeID(cubeID),
    cardCount: known?.cardCount ?? 540,
  };
}

/**
 * Look up a cube's display name and mainboard card count.
 *
 * `GET /cube/{cubeID}` is rate-limited because it proxies CubeCobra, so callers
 * should debounce user input rather than looking up every keystroke.
 */
export async function lookupCube(cubeID: string): Promise<CubeInfo> {
  const trimmed = cubeID.trim();
  if (!trimmed) throw new Error('Cube ID is required.');

  const cached = cubeCache.get(trimmed);
  if (cached) return cached;

  let cube: CubeInfo;
  if (USE_MOCK) {
    cube = await mockLookupCube(trimmed);
  } else {
    const raw = await requestJson<RawCubeInfo>(`/cube/${encodeURIComponent(trimmed)}`);
    cube = normalizeCube(raw, trimmed);
  }

  cubeCache.set(trimmed, cube);
  return cube;
}

/** Test helper: clear memoized lookups between cases. */
export function clearCubeLookupCache(): void {
  cubeCache.clear();
}
