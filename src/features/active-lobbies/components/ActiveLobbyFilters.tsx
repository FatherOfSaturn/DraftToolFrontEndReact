import type {
  ActiveLobbyFilterState,
  ActiveLobbySort,
  DraftTypeFilter,
} from '../model/activeLobbyFilters';
import { DRAFT_TYPE_OPTIONS } from '../model/activeLobbyTypes';

interface ActiveLobbyFiltersProps {
  value: ActiveLobbyFilterState;
  onChange: (next: ActiveLobbyFilterState) => void;
}

/**
 * Search, the draft-type and sort selects, and the Hide Private / Hide Full
 * toggles (both breakpoints). Sort stays mobile-only, matching the mockups.
 */
export function ActiveLobbyFilters({ value, onChange }: ActiveLobbyFiltersProps) {
  function update(patch: Partial<ActiveLobbyFilterState>) {
    onChange({ ...value, ...patch });
  }

  return (
    <div className="bg-surface-container-low/80 backdrop-blur-md border border-outline-variant/40 rounded-xl p-sm flex flex-col lg:flex-row lg:items-center gap-sm">
      <div className="relative flex-1 lg:min-w-[260px]">
        <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px]">
          search
        </span>
        <input
          className="w-full bg-surface-container-lowest border border-outline-variant/40 rounded-lg pl-10 pr-4 py-2 font-body-md text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:outline-hidden focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all"
          placeholder="Search by Cube Name, Creator, or Lobby Code..."
          type="text"
          value={value.search}
          onChange={(e) => update({ search: e.target.value })}
          aria-label="Search active lobbies"
        />
      </div>

      <div className="flex flex-col lg:flex-row lg:items-center gap-sm">
        <div className="flex items-center gap-sm">
          <select
            aria-label="Filter by draft type"
            value={value.draftType}
            onChange={(e) => update({ draftType: e.target.value as DraftTypeFilter })}
            className="shrink-0 font-label-sm text-label-sm px-3 py-1.5 rounded-full bg-surface-container-low text-on-surface-variant border border-outline-variant/50 focus:border-primary focus:outline-hidden cursor-pointer"
          >
            <option value="all">All Types</option>
            {DRAFT_TYPE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort lobbies"
            value={value.sort}
            onChange={(e) => update({ sort: e.target.value as ActiveLobbySort })}
            className="lg:hidden ml-auto shrink-0 font-label-sm text-label-sm px-3 py-1.5 rounded-full bg-surface-container-low text-on-surface-variant border border-outline-variant/50 focus:border-primary focus:outline-hidden cursor-pointer"
          >
            <option value="time">Sort: Time</option>
            <option value="players">Sort: Players</option>
          </select>
        </div>

        <div className="hidden lg:block h-6 w-px bg-outline-variant/30" />

        <div className="flex items-center justify-between lg:justify-end gap-sm">
          <FilterToggle
            id="hide-private-lobbies"
            label="Hide Private"
            checked={value.hidePrivate}
            onChange={(hidePrivate) => update({ hidePrivate })}
          />
          <FilterToggle
            id="hide-full-lobbies"
            label="Hide Full"
            checked={value.hideFull}
            onChange={(hideFull) => update({ hideFull })}
          />
        </div>
      </div>
    </div>
  );
}

interface FilterToggleProps {
  id: string;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

function FilterToggle({ id, label, checked, onChange }: FilterToggleProps) {
  return (
    <label
      htmlFor={id}
      className="inline-flex items-center gap-sm cursor-pointer select-none px-1 py-1.5 rounded-lg hover:bg-surface-container-high/40 transition-colors"
    >
      <input
        id={id}
        type="checkbox"
        className="sr-only peer"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="w-9 h-5 bg-surface-container-highest rounded-full peer-checked:bg-inverse-primary relative transition-colors border border-outline-variant/50 after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-on-surface after:rounded-full after:h-3.5 after:w-3.5 after:transition-all peer-checked:after:translate-x-4" />
      <span className="font-label-sm text-label-sm text-on-surface-variant">{label}</span>
    </label>
  );
}
