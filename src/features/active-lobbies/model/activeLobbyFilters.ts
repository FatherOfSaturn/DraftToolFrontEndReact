import {
  isLobbyFull,
  type ActiveLobby,
  type ActiveLobbyDraftType,
} from './activeLobbyTypes';

export type DraftTypeFilter = 'all' | ActiveLobbyDraftType;
export type ActiveLobbySort = 'time' | 'players';

export interface ActiveLobbyFilterState {
  search: string;
  draftType: DraftTypeFilter;
  hidePrivate: boolean;
  hideFull: boolean;
  sort: ActiveLobbySort;
}

export const DEFAULT_ACTIVE_LOBBY_FILTERS: ActiveLobbyFilterState = {
  search: '',
  draftType: 'all',
  hidePrivate: false,
  hideFull: false,
  sort: 'time',
};

export type ActiveLobbyVisibilityFilters = Pick<
  ActiveLobbyFilterState,
  'search' | 'draftType' | 'hidePrivate' | 'hideFull'
>;

/** Applies the search box, draft-type pill, and the two visibility toggles. */
export function filterActiveLobbies(
  lobbies: readonly ActiveLobby[],
  { search, draftType, hidePrivate, hideFull }: ActiveLobbyVisibilityFilters
): ActiveLobby[] {
  const query = search.trim().toLowerCase();

  return lobbies.filter((lobby) => {
    if (draftType !== 'all' && lobby.draftType !== draftType) return false;
    if (hidePrivate && lobby.visibility === 'private') return false;
    if (hideFull && isLobbyFull(lobby)) return false;
    if (!query) return true;

    return (
      lobby.cubeName.toLowerCase().includes(query) ||
      lobby.creatorName.toLowerCase().includes(query) ||
      lobby.lobbyCode.toLowerCase().includes(query)
    );
  });
}

/** Newest first by default; "players" puts the fullest tables on top. */
export function sortActiveLobbies(
  lobbies: readonly ActiveLobby[],
  sort: ActiveLobbySort
): ActiveLobby[] {
  const byNewest = (a: ActiveLobby, b: ActiveLobby) =>
    Date.parse(b.createdAt) - Date.parse(a.createdAt);

  const sorted = [...lobbies];
  if (sort === 'players') {
    return sorted.sort(
      (a, b) => b.playerCount - a.playerCount || byNewest(a, b)
    );
  }
  return sorted.sort(byNewest);
}

export function selectActiveLobbies(
  lobbies: readonly ActiveLobby[],
  state: ActiveLobbyFilterState
): ActiveLobby[] {
  return sortActiveLobbies(filterActiveLobbies(lobbies, state), state.sort);
}

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

/** Compact "4m ago" style label used in the Created column. */
export function formatRelativeTime(iso: string, now: number = Date.now()): string {
  const created = Date.parse(iso);
  if (Number.isNaN(created)) return '—';

  const elapsed = Math.max(0, now - created);
  if (elapsed < MINUTE_MS) return 'just now';
  if (elapsed < HOUR_MS) return `${Math.floor(elapsed / MINUTE_MS)}m ago`;
  if (elapsed < DAY_MS) return `${Math.floor(elapsed / HOUR_MS)}h ago`;
  return `${Math.floor(elapsed / DAY_MS)}d ago`;
}
