import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Header } from '../../../shared/components/layout/Header';
import { Footer } from '../../../shared/components/layout/Footer';
import { FindGameSection } from '../components/FindGameSection';
import { LabeledTextField } from '../components/LabeledTextField';
import { LobbyView } from '../../lobby/components/LobbyView';
import { LobbyConnecting } from '../../lobby/components/LobbyConnecting';
import { JoinLobbyPrompt } from '../../lobby/components/JoinLobbyPrompt';
import { LobbyInviteStatus } from '../../lobby/components/LobbyInviteStatus';
import { PrivateLobbyFields } from '../../lobby/components/PrivateLobbyFields';
import { useLobbyRoom } from '../../lobby/hooks/useLobbyRoom';
import { useCubeLookup } from '../hooks/useCubeLookup';
import { CubeLookupHint, cubeLookupFieldStatus } from '../components/CubeLookupStatus';
import { getErrorMessage } from '../../../shared/lib/errors';
import { CUBE_ID_TOOLTIP } from '../../../shared/lib/cubeTooltip';
import { useAuth } from '../../auth/AuthContext';

interface DraftSetupPageProps {
  onEnterDraft: (gameID: string, playerName: string) => void;
}

const MAX_EXTRA_PICKS = 8;

export function DraftSetupPage({ onEnterDraft }: DraftSetupPageProps) {
  const { account } = useAuth();
  const [searchParams] = useSearchParams();

  // Setup form state
  const [cubeID, setCubeID] = useState(() => searchParams.get('cubeID') ?? '');
  const [yourName, setYourName] = useState('');
  const [extraPicks, setExtraPicks] = useState(2);
  const [privateLobby, setPrivateLobby] = useState(false);
  const [passkey, setPasskey] = useState('');
  const [passkeyError, setPasskeyError] = useState<string | null>(null);

  // Autofill your name from the account once it loads (async). Uses the
  // display name with email as a fallback, and skips if the user already typed.
  useEffect(() => {
    if (!account) return;
    const displayName = account.displayName || account.email || '';
    if (displayName && !yourName) {
      setYourName(displayName);
    }
  }, [account, yourName]);

  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const room = useLobbyRoom({ onEnterDraft });
  const cubeLookup = useCubeLookup(cubeID);
  const cubeReady = cubeLookup.status === 'success' && cubeLookup.cube !== null;

  async function handleCreateLobby() {
    if (!cubeReady) {
      setCreateError('Look up a valid cube before creating the lobby.');
      return;
    }
    if (!cubeID.trim() || !yourName.trim()) {
      setCreateError('Cube ID and your name are required.');
      return;
    }
    if (privateLobby && !passkey.trim()) {
      setPasskeyError('A passkey is required for a private lobby.');
      return;
    }

    setCreating(true);
    setCreateError(null);
    setPasskeyError(null);
    try {
      await room.createLobby({
        draftType: 'pyramid',
        config: {
          cubeID: cubeID.trim(),
          ...(cubeLookup.cube ? { cubeName: cubeLookup.cube.cubeName } : {}),
          numberOfDoubleDraftPicksPerPlayer: extraPicks,
        },
        hostDisplayName: yourName.trim(),
        privateLobby,
        passkey: passkey.trim() || undefined,
      });
    } catch (err) {
      setCreateError(getErrorMessage(err));
    } finally {
      setCreating(false);
    }
  }

  const inLobby = room.inLobby;

  return (
    <div className="min-h-screen flex flex-col font-body-md">
      <Header />

      <main className="flex-grow pt-24 pb-xl relative">
        <div className="max-w-[1200px] mx-auto relative z-10 px-4">
          <section className="text-center mb-xl">
            <h1 className="font-display text-display mb-4 text-on-surface">Pyramid Draft</h1>
            <p className="font-body-lg text-body-lg text-on-surface-variant max-w-2xl mx-auto">
              Two person draft of a cube. Hate drafting is more difficult. Easier to have a plan going in to a draft. Will see over 90% of a standard cube size. See the <a href="https://desolatelighthouse.wordpress.com/2020/12/21/pyramid-draft/" className="text-primary hover:underline">
                wordpress here
              </a> for more information.
            </p>
          </section>

          {inLobby && room.currentLobby && room.mySlotIndex !== null ? (
            <div className="max-w-[700px] mx-auto">
              <LobbyView
                lobbyInfo={room.currentLobby}
                mySlotIndex={room.mySlotIndex}
                isHost={room.isHost}
                hostSlotIndex={room.hostSlotIndex}
                onlineSlots={room.onlineSlots}
                onStart={room.startGame}
                onLeave={room.leaveLobby}
                onKickPlayer={room.kickPlayer}
                isStarting={room.isStarting}
                error={room.actionError ?? createError}
              />
            </div>
          ) : inLobby ? (
            <LobbyConnecting
              lobbyCode={room.lobbyCode}
              mode={room.connectionMode}
              error={room.connectionError ?? room.joinError}
              onLeave={room.leaveLobby}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-lg items-stretch">
              {/* Path 1: Create a Game */}
              <div className="glass-panel p-lg rounded-xl flex flex-col">
                <div className="mb-8">
                  <div className="flex items-center gap-3 mb-2">
                    <span className="material-symbols-outlined text-primary text-3xl">auto_fix_high</span>
                    <h2 className="font-headline-md text-headline-md text-on-surface">Create Pyramid Draft</h2>
                  </div>
                  <p className="text-on-surface-variant font-body-md">
                    Create a lobby and share the link with your partner. They'll join automatically.
                  </p>
                </div>

                <div className="space-y-6 flex-grow">
                  <LabeledTextField
                    label="CUBE ID"
                    placeholder="visitor"
                    value={cubeID}
                    onChange={setCubeID}
                    tooltip={CUBE_ID_TOOLTIP}
                    error={cubeLookup.error}
                    hint={cubeLookup.status === 'success' ? <CubeLookupHint lookup={cubeLookup} /> : null}
                    status={cubeLookupFieldStatus(cubeLookup)}
                  />
                  <LabeledTextField
                    label={account ? 'YOUR NAME (AUTO-POPULATED)' : 'YOUR NAME'}
                    placeholder="Your name"
                    value={yourName}
                    onChange={setYourName}
                    error={room.joinError}
                  />
                  <PrivateLobbyFields
                    enabled={privateLobby}
                    passkey={passkey}
                    onEnabledChange={(enabled) => {
                      setPrivateLobby(enabled);
                      if (!enabled) setPasskeyError(null);
                    }}
                    onPasskeyChange={(value) => {
                      setPasskey(value);
                      if (value.trim()) setPasskeyError(null);
                    }}
                    error={passkeyError}
                    disabled={creating}
                  />
                  <div className="relative">
                    <div className="flex items-center gap-1.5 mb-2">
                      <label className="block font-label-md text-label-md text-primary">EXTRA PICKS</label>
                      <span className="inline-flex group/extra-tooltip">
                        <span className="material-symbols-outlined text-base text-on-surface-variant cursor-help" aria-hidden="true">help</span>
                        <span className="absolute bottom-full left-0 mb-2 w-full max-w-[500px] px-3 py-1.5 bg-surface-container-high text-on-surface text-label-sm rounded-lg opacity-0 group-hover/extra-tooltip:opacity-100 transition-opacity pointer-events-none border border-outline-variant/30 shadow-lg z-50">
                          How many packs would you want to be able to select 2 cards from, rather than the standard 1?
                        </span>
                      </span>
                    </div>
                    <div className="flex items-center gap-4">
                      <input
                        className="flex-grow accent-primary"
                        max={MAX_EXTRA_PICKS}
                        min={0}
                        type="range"
                        value={extraPicks}
                        onChange={(e) => setExtraPicks(Number(e.target.value))}
                      />
                      <span className="bg-surface-container-high px-3 py-1 rounded-md font-label-md text-tertiary">
                        {extraPicks}
                      </span>
                    </div>
                  </div>
                </div>

                {createError && <p className="mt-4 text-sm text-error">{createError}</p>}

                <button
                  className="w-full mt-lg mana-gradient text-on-primary-container font-bold py-4 rounded-xl border border-[color:var(--glass-border)] shadow-lg hover:brightness-110 active:scale-95 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  onClick={handleCreateLobby}
                  disabled={creating || !cubeReady}
                >
                  <span className="material-symbols-outlined">lan</span>
                  {creating ? 'Creating…' : 'Create Lobby'}
                </button>
              </div>

              {/* Path 2: Find a Game */}
              <FindGameSection onEnterDraft={onEnterDraft} />
            </div>
          )}

          {room.inviteBlocked && (
            <LobbyInviteStatus
              error={room.inviteError}
              onClose={room.cancelJoinPrompt}
            />
          )}

          {room.joinPrompt && (
            <JoinLobbyPrompt
              prefillName={room.accountDisplayName}
              requiresPasskey={room.joinPrompt.requiresPasskey}
              error={room.joinPrompt.error}
              submitting={room.isJoining}
              disabled={room.joinConflict}
              onSubmit={({ displayName, passkey: submittedPasskey }) =>
                void room.submitJoinPrompt({ displayName, passkey: submittedPasskey })
              }
              onCancel={room.cancelJoinPrompt}
              onLeave={room.leaveLobby}
            />
          )}

          {/* Status section */}
          {!inLobby && (
            <section className="mt-xl glass-panel p-md rounded-xl border-outline-variant/20">
              <div className="flex flex-col md:flex-row justify-between items-center gap-md">
                <div className="flex items-center gap-8">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-tertiary-container animate-pulse" />
                    <span className="font-label-md text-label-sm text-on-surface-variant">SERVERS: STABLE</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-outline text-sm">groups</span>
                    <span className="font-label-md text-label-sm text-on-surface-variant">
                      ACTIVE DRAFTS: 1,248
                    </span>
                  </div>
                </div>
                <div className="flex gap-4">
                  <div className="bg-surface-container px-4 py-2 rounded-lg border border-outline-variant/30 flex items-center gap-3">
                    <span className="material-symbols-outlined text-primary text-sm">bolt</span>
                    <span className="font-label-md text-label-sm text-on-surface">LATENCY: 24MS</span>
                  </div>
                  <div className="bg-surface-container px-4 py-2 rounded-lg border border-outline-variant/30 flex items-center gap-3">
                    <span className="material-symbols-outlined text-tertiary text-sm">history</span>
                    <span className="font-label-md text-label-sm text-on-surface">LAST DRAFT: 2M AGO</span>
                  </div>
                </div>
              </div>
            </section>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
