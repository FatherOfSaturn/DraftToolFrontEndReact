import { useEffect, useMemo, useState } from 'react';
import { Footer } from '../../../shared/components/layout/Footer';
import { Header } from '../../../shared/components/layout/Header';
import { Spinner } from '../../../shared/components/Spinner';
import { useToast } from '../../../shared/components/Toast';
import { useAuth } from '../../auth/AuthContext';
import { lobbyApi } from '../../lobby/api/lobbyApi';
import type { LobbyInfo } from '../../lobby/model/lobbyTypes';
import { lobbyJoinErrorMessage } from '../../lobby/lib/lobbyErrors';
import { saveLobbySession } from '../../lobby/lib/lobbySession';
import { toActiveLobby } from '../api/activeLobbiesApi';
import { ActiveLobbyCard } from '../components/ActiveLobbyCard';
import { ActiveLobbyFilters } from '../components/ActiveLobbyFilters';
import { ActiveLobbyTable } from '../components/ActiveLobbyTable';
import { JoinLobbyModal } from '../components/JoinLobbyModal';
import { useLobbyDirectory } from '../hooks/useLobbyDirectory';
import {
  DEFAULT_ACTIVE_LOBBY_FILTERS,
  selectActiveLobbies,
  type ActiveLobbyFilterState,
} from '../model/activeLobbyFilters';
import type { ActiveLobby } from '../model/activeLobbyTypes';

export interface ActiveLobbiesPageProps {
  /** Routes to the draft-type picker so the user can start a new lobby. */
  onCreateLobby?: () => void;
  /** Called after a successful join so the route can open the lobby view. */
  onJoined?: (lobby: LobbyInfo) => void;
}

interface JoinInput {
  displayName: string;
  passkey?: string;
}

/**
 * Browse open draft lobbies from the public REST directory and its
 * `/ws/lobbies` updates. Joining posts to the real endpoint and then hands the
 * lobby to the caller, which routes into the existing setup-page lobby view.
 */
export function ActiveLobbiesPage({ onCreateLobby, onJoined }: ActiveLobbiesPageProps) {
  const { account } = useAuth();
  const { showToast } = useToast();
  const directory = useLobbyDirectory();

  const [filters, setFilters] = useState<ActiveLobbyFilterState>(DEFAULT_ACTIVE_LOBBY_FILTERS);
  const [selectedLobby, setSelectedLobby] = useState<ActiveLobby | null>(null);
  const [isJoining, setIsJoining] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  // Keep relative timestamps fresh without re-fetching the directory.
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);

  const lobbies = useMemo(
    () => directory.lobbies.map(toActiveLobby),
    [directory.lobbies]
  );

  const visibleLobbies = useMemo(
    () => selectActiveLobbies(lobbies, filters),
    [lobbies, filters]
  );

  const isLoading = directory.loading;
  const loadError = directory.error && lobbies.length === 0 ? directory.error : null;

  async function handleJoin(input: JoinInput) {
    if (!selectedLobby) return;

    setIsJoining(true);
    setJoinError(null);
    const accountID = account?.accountID ?? null;

    try {
      const result = await lobbyApi.joinLobby(selectedLobby.lobbyCode, {
        accountID,
        displayName: input.displayName.trim(),
        passkey: input.passkey,
      });

      const players = result.lobby.players;
      const myPlayer =
        (accountID ? players.find((player) => player.accountID === accountID) : undefined) ??
        players.find((player) => player.displayName === input.displayName.trim()) ??
        [...players].sort((a, b) => b.slotIndex - a.slotIndex)[0];

      saveLobbySession({
        lobbyCode: result.lobby.lobbyCode,
        playerToken: result.playerToken,
        slotIndex: myPlayer?.slotIndex ?? 0,
        displayName: myPlayer?.displayName ?? input.displayName.trim(),
        isHost: myPlayer?.accountID === result.lobby.hostAccountID,
      });

      showToast(`Joined lobby ${result.lobby.lobbyCode}`);
      setSelectedLobby(null);
      onJoined?.(result.lobby);
    } catch (err) {
      setJoinError(
        lobbyJoinErrorMessage(err, {
          privateLobby: selectedLobby.visibility === 'private',
        })
      );
    } finally {
      setIsJoining(false);
    }
  }

  function openJoinModal(lobby: ActiveLobby) {
    setJoinError(null);
    setSelectedLobby(lobby);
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
                <div className="flex flex-wrap items-center gap-sm mb-base">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-primary/10 border border-primary/30 text-primary font-label-sm text-label-sm">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                    {isLoading ? 'Scanning…' : `${lobbies.length} RITUALS ACTIVE`}
                  </span>
                  <DirectoryModeBadge mode={directory.mode} />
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

          {isLoading && lobbies.length === 0 ? (
            <div className="bg-surface-container-low/70 border border-outline-variant/40 rounded-xl">
              <Spinner className="py-xl" label="Loading active lobbies" />
            </div>
          ) : loadError ? (
            <div className="bg-surface-container-low/70 border border-outline-variant/40 rounded-xl py-xl px-md text-center">
              <span className="material-symbols-outlined text-[40px] text-error mb-sm">error</span>
              <p className="font-headline-md text-headline-md text-on-surface">
                Couldn't load lobbies
              </p>
              <p className="font-body-md text-body-md text-on-surface-variant mt-xs">{loadError}</p>
              <button
                type="button"
                onClick={() => void directory.refresh()}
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
              {directory.error && (
                <div className="mb-sm rounded-lg border border-tertiary/30 bg-tertiary/10 px-sm py-2 font-label-sm text-label-sm text-tertiary flex items-center gap-2">
                  <span className="material-symbols-outlined text-[16px]">wifi_off</span>
                  {directory.error}
                </div>
              )}
              <div className="hidden lg:block">
                <ActiveLobbyTable
                  lobbies={visibleLobbies}
                  now={now}
                  onJoin={openJoinModal}
                />
              </div>
              <div className="lg:hidden flex flex-col gap-sm">
                {visibleLobbies.map((lobby) => (
                  <ActiveLobbyCard
                    key={lobby.lobbyCode}
                    lobby={lobby}
                    now={now}
                    onJoin={openJoinModal}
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
          defaultDisplayName={account?.displayName || account?.email || ''}
          isJoining={isJoining}
          error={joinError}
          onClose={() => {
            if (isJoining) return;
            setSelectedLobby(null);
            setJoinError(null);
          }}
          onJoin={(input) => void handleJoin(input)}
        />
      )}
    </div>
  );
}

function DirectoryModeBadge({ mode }: { mode: 'connecting' | 'live' | 'polling' | 'offline' }) {
  if (mode === 'live') {
    return (
      <span
        className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-tertiary/10 border border-tertiary/30 text-tertiary font-label-sm text-label-sm"
        title="Lobby list updates in realtime"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-tertiary" />
        LIVE
      </span>
    );
  }
  if (mode === 'polling') {
    return (
      <span
        className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-surface-container-highest/70 border border-outline-variant/40 text-on-surface-variant font-label-sm text-label-sm"
        title="Realtime updates unavailable; refreshing periodically"
      >
        <span className="material-symbols-outlined text-[13px]">sync</span>
        POLLING
      </span>
    );
  }
  if (mode === 'offline') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-error/10 border border-error/30 text-error font-label-sm text-label-sm">
        <span className="material-symbols-outlined text-[13px]">wifi_off</span>
        OFFLINE
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-surface-container-highest/70 border border-outline-variant/40 text-on-surface-variant font-label-sm text-label-sm">
      <span className="material-symbols-outlined text-[13px] animate-spin">sync</span>
      CONNECTING
    </span>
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
