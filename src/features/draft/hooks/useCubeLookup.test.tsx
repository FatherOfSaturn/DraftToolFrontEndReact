import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../../shared/api/httpClient';
import { useCubeLookup } from './useCubeLookup';

const { lookupCube } = vi.hoisted(() => ({ lookupCube: vi.fn() }));

vi.mock('../api/cubeApi', () => ({ lookupCube }));

describe('useCubeLookup', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    lookupCube.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('debounces typing and resolves the cube', async () => {
    lookupCube.mockResolvedValue({
      cubeID: 'my-cube',
      cubeName: 'My Cube',
      cardCount: 360,
    });

    const { result, rerender } = renderHook(
      ({ cubeID }) => useCubeLookup(cubeID, { debounceMs: 500 }),
      { initialProps: { cubeID: 'm' } }
    );

    rerender({ cubeID: 'my-cube' });
    expect(result.current.status).toBe('loading');

    await act(async () => {
      vi.advanceTimersByTime(499);
    });
    expect(lookupCube).not.toHaveBeenCalled();

    await act(async () => {
      vi.advanceTimersByTime(1);
    });

    expect(lookupCube).toHaveBeenCalledWith('my-cube');
    expect(result.current).toMatchObject({
      status: 'success',
      cube: { cubeName: 'My Cube', cardCount: 360 },
      error: null,
    });
  });

  it('rejects malformed IDs without calling the API', async () => {
    const { result } = renderHook(() => useCubeLookup('not a cube', { debounceMs: 500 }));

    expect(result.current.status).toBe('error');
    expect(result.current.error).toMatch(/1–64/);

    await act(async () => {
      vi.advanceTimersByTime(1000);
    });
    expect(lookupCube).not.toHaveBeenCalled();
  });

  it('maps a missing cube to a readable error', async () => {
    lookupCube.mockRejectedValue(new ApiError(404, 'GET', '/cube/missing', ''));

    const { result } = renderHook(() => useCubeLookup('missing', { debounceMs: 0 }));

    await act(async () => {
      vi.advanceTimersByTime(0);
    });

    expect(result.current).toMatchObject({
      status: 'error',
      cube: null,
      error: 'Cube not found. Check the Cube ID.',
    });
  });
});
