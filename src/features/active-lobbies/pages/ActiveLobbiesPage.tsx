import { useEffect, useMemo, useState } from 'react';
import { Footer } from '../../../shared/components/layout/Footer';
import { Header } from '../../../shared/components/layout/Header';
import { Spinner } from '../../../shared/components/Spinner';
import { useToast } from '../../../shared/components/Toast';
import { getErrorMessage } from '../../../shared/lib/errors';
import { getActiveLobbies } from '../api/activeLobbiesApi';
import { ActiveLobbyCard } from '../components/ActiveLobbyCard';
import { ActiveLobbyFilters } from '../components/ActiveLobbyFilters';
import { ActiveLobbyTable } from '../components/ActiveLobbyTable';
import { JoinLobbyModal } from '../components/JoinLobbyModal';
import {
  DEFAULT_ACTIVE_LOBBY_FILTERS,
  selectActiveLobbies,
  type ActiveLobbyFilterState,
} from '../model/activeLobbyFilters';
import type { ActiveLobby } from '../model/activeLobbyTypes';

export interface ActiveLobbiesPageProps {
  /** Routes to the draft-type picker so the user can start a new lobby. */
  onCreateLobby?: () => void;
}

/**
 * Browse open draft lobbies. Data comes from the `activeLobbiesApi` stub;
 * joining only opens a confirmation modal and shows a placeholder toast until
 * the backend join endpoint exists.
 */
export function ActiveLobbiesPage({ onCreateLobby }: ActiveLobbiesPageProps) {
  const { showToast } = useToast();
  const [lobbies, setLobbies] = useState<ActiveLobby[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<ActiveLobbyFilterState>(DEFAULT_ACTIVE_LOBBY_FILTERS);
  const [selectedLobby, setSelectedLobby] = useState<ActiveLobby | null>(null);
  // Captured with the data so every "4m ago" label stays stable between renders.
  const [loadedAt, setLoadedAt] = useState(() => Date.now());
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError(null);

    getActiveLobbies()
      .then((list) => {
        if (cancelled) return;
        setLobbies(list);
        setLoadedAt(Date.now());
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(getErrorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const visibleLobbies = useMemo(
    () => selectActiveLobbies(lobbies, filters),
    [lobbies, filters]
  );

  function handleJoin(lobby: ActiveLobby) {
    setSelectedLobby(null);
    // Placeholder until the join endpoint exists — see activeLobbiesApi.ts.
    showToast(`Joining lobby ${lobby.lobbyCode}`);
  }

  return (
    <div className="min-h-screen relative flex flex-col font-body-md selection:bg-primary-container selection:text-on-primary-container">
      <DecorativeGlow />
      <Header />

      <main className="relative z-10 flex-grow pt-24 pb-xl px-margin-mobile md:px-margin-desktop">
        <div className="max-w-[1200px] mx-auto">
          <section className="mb-lg">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-md mb-md">
              <div>
                <div className="flex items-center gap-sm mb-base">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-primary/10 border border-primary/30 text-primary font-label-sm text-label-sm">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                    {isLoading ? 'Scanning…' : `${lobbies.length} RITUALS ACTIVE`}
                  </span>
                </div>
                <h1 className="font-display text-display text-on-surface tracking-tight">
                  Active Lobbies
                </h1>
                <p className="font-body-md text-body-md text-on-surface-variant mt-xs">
                  Browse open draft rituals or join a private table.
                </p>
              </div>
              <button
                type="button"
                onClick={onCreateLobby}
                className="w-full md:w-auto inline-flex items-center justify-center gap-base px-5 py-2.5 rounded-lg bg-primary text-on-primary font-label-md text-label-md font-semibold hover:brightness-110 transition-all active:scale-95 shadow-[0_8px_24px_-4px_var(--glow-primary)]"
              >
                <span className="material-symbols-outlined text-[18px]">add_circle</span>
                Create Lobby
              </button>
            </div>

            <ActiveLobbyFilters value={filters} onChange={setFilters} />
          </section>

          {isLoading ? (
            <div className="bg-surface-container-low/70 border border-outline-variant/40 rounded-xl">
              <Spinner className="py-xl" label="Loading active lobbies" />
            </div>
          ) : error ? (
            <div className="bg-surface-container-low/70 border border-outline-variant/40 rounded-xl py-xl px-md text-center">
              <span className="material-symbols-outlined text-[40px] text-error mb-sm">error</span>
              <p className="font-headline-md text-headline-md text-on-surface">
                Couldn't load lobbies
              </p>
              <p className="font-body-md text-body-md text-on-surface-variant mt-xs">{error}</p>
              <button
                type="button"
                onClick={() => setReloadKey((key) => key + 1)}
                className="mt-md inline-flex items-center gap-base px-4 py-2 rounded-lg border border-secondary/40 text-secondary font-label-sm text-label-sm hover:bg-secondary/10 transition-all active:scale-95"
              >
                <span className="material-symbols-outlined text-[16px]">refresh</span>
                Try again
              </button>
            </div>
          ) : visibleLobbies.length === 0 ? (
            <div className="py-xl px-md text-center bg-surface-container-low/60 rounded-xl border border-outline-variant/30">
              <span className="material-symbols-outlined text-[40px] text-on-surface-variant/50 mb-sm">
                search_off
              </span>
              <p className="font-headline-md text-headline-md text-on-surface">
                No matching rituals found
              </p>
              <p className="font-body-md text-body-md text-on-surface-variant mt-xs">
                Try adjusting your search query or filters.
              </p>
            </div>
          ) : (
            <>
              <div className="hidden lg:block">
                <ActiveLobbyTable
                  lobbies={visibleLobbies}
                  now={loadedAt}
                  onJoin={setSelectedLobby}
                />
              </div>
              <div className="lg:hidden flex flex-col gap-sm">
                {visibleLobbies.map((lobby) => (
                  <ActiveLobbyCard
                    key={lobby.lobbyCode}
                    lobby={lobby}
                    now={loadedAt}
                    onJoin={setSelectedLobby}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </main>

      <Footer />

      {selectedLobby && (
        <JoinLobbyModal
          lobby={selectedLobby}
          onClose={() => setSelectedLobby(null)}
          onJoin={handleJoin}
        />
      )}
    </div>
  );
}

function DecorativeGlow() {
  return (
    <>
      <div className="fixed top-1/4 -left-32 w-96 h-96 bg-primary/10 rounded-full blur-[120px] pointer-events-none z-0" />
      <div className="fixed bottom-1/4 -right-32 w-80 h-80 bg-secondary/10 rounded-full blur-[100px] pointer-events-none z-0" />
    </>
  );
}
