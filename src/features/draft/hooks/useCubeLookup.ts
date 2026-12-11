import { useEffect, useRef, useState } from 'react';
import { ApiError } from '../../../shared/api/httpClient';
import { lookupCube, type CubeInfo } from '../api/cubeApi';

const CUBE_ID_PATTERN = /^[A-Za-z0-9._-]{1,64}$/;
const DEFAULT_DEBOUNCE_MS = 500;

export type CubeLookupStatus = 'idle' | 'loading' | 'success' | 'error';

export interface CubeLookupResult {
  status: CubeLookupStatus;
  cube: CubeInfo | null;
  error: string | null;
}

function describeLookupError(error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.status) {
      case 400:
        return 'That Cube ID is not valid.';
      case 404:
        return 'Cube not found. Check the Cube ID.';
      case 429:
        return 'Too many cube lookups. Wait a moment and try again.';
      case 502:
        return 'CubeCobra is unavailable right now. Try again shortly.';
      default:
        break;
    }
  }
  return error instanceof Error && error.message
    ? error.message
    : 'Could not look up that cube. Check the Cube ID and try again.';
}

/**
 * Resolves a cube ID through `GET /cube/{cubeID}` after the user stops typing.
 * Invalid IDs are reported locally without spending the backend rate limit.
 */
export function useCubeLookup(
  cubeID: string,
  { debounceMs = DEFAULT_DEBOUNCE_MS }: { debounceMs?: number } = {}
): CubeLookupResult {
  const trimmed = cubeID.trim();
  const [result, setResult] = useState<CubeLookupResult>({
    status: 'idle',
    cube: null,
    error: null,
  });
  const requestID = useRef(0);

  useEffect(() => {
    const id = ++requestID.current;

    if (!trimmed) {
      setResult({ status: 'idle', cube: null, error: null });
      return;
    }

    if (!CUBE_ID_PATTERN.test(trimmed)) {
      setResult({
        status: 'error',
        cube: null,
        error: 'Use 1–64 letters, digits, dots, underscores or dashes.',
      });
      return;
    }

    setResult({ status: 'loading', cube: null, error: null });

    const timer = setTimeout(() => {
      lookupCube(trimmed)
        .then((cube) => {
          if (id === requestID.current) {
            setResult({ status: 'success', cube, error: null });
          }
        })
        .catch((error: unknown) => {
          if (id === requestID.current) {
            setResult({ status: 'error', cube: null, error: describeLookupError(error) });
          }
        });
    }, debounceMs);

    return () => clearTimeout(timer);
  }, [trimmed, debounceMs]);

  return result;
}
