import type { CubeLookupResult } from '../hooks/useCubeLookup';

/** Maps the lookup state onto the icon shown beside the cube ID label. */
export function cubeLookupFieldStatus(
  lookup: CubeLookupResult
): 'loading' | 'valid' | 'invalid' | undefined {
  if (lookup.status === 'loading') return 'loading';
  if (lookup.status === 'success') return 'valid';
  if (lookup.status === 'error') return 'invalid';
  return undefined;
}

/** Shows the resolved cube name and mainboard card count under the cube ID. */
export function CubeLookupHint({ lookup }: { lookup: CubeLookupResult }) {
  if (lookup.status !== 'success' || !lookup.cube) return null;

  return (
    <>
      Found <span className="font-bold text-on-surface">{lookup.cube.cubeName}</span>
      {' · '}
      {lookup.cube.cardCount.toLocaleString()} cards
    </>
  );
}
