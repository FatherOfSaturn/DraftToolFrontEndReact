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

interface ClassicDraftSetupPageProps {
  onEnterDraft: (gameID: string, playerName: string) => void;
}

export function ClassicDraftSetupPage({ onEnterDraft }: ClassicDraftSetupPageProps) {
  const { account } = useAuth();
  const [searchParams] = useSearchParams();

  // Setup form state
  const [cubeID, setCubeID] = useState(() => searchParams.get('cubeID') ?? '');
  const [yourName, setYourName] = useState('');
  const [numberOfPlayers, setNumberOfPlayers] = useState(4);

  // Autofill your name from the account once it loads (async). Uses the
  // display name with email as a fallback, and skips if the user already typed.
  useEffect(() => {
    if (!account) return;
    const displayName = account.displayName || account.email || '';
    if (displayName && !yourName) {
      setYourName(displayName);
    }
  }, [account, yourName]);
  const [packsPerPlayer, setPacksPerPlayer] = useState(3);
  const [cardsPerPack, setCardsPerPack] = useState(15);
  const [privateLobby, setPrivateLobby] = useState(false);
  const [passkey, setPasskey] = useState('');
  const [passkeyError, setPasskeyError] = useState<string | null>(null);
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
        draftType: 'classic',
        config: {
          cubeID: cubeID.trim(),
          ...(cubeLookup.cube ? { cubeName: cubeLookup.cube.cubeName } : {}),
          numberOfPlayers,
          packsPerPlayer,
          cardsPerPack,
        },
        hostDisplayName: yourName.trim(),
        minPlayers: numberOfPlayers,
        maxPlayers: numberOfPlayers,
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
        <div className="max-w-[1200px] mx-auto relative z-10 px-margin-mobile md:px-margin-desktop">
          <section className="text-center mb-xl">
            <h1 className="font-display text-display mb-4 text-on-surface">Classic Draft</h1>
            <p className="font-body-lg text-body-lg text-on-surface-variant max-w-2xl mx-auto">
              The traditional draft experience. Gather up to 12 players, set your cube and pack
              configuration, and draft like the pros.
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
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-lg items-stretch">
              {/* Left Column: Create Lobby */}
              <div className="lg:col-span-7 flex flex-col gap-lg">
                <div className="glass-panel p-lg rounded-xl flex flex-col">
                  <div className="mb-8">
                    <div className="flex items-center gap-3 mb-2">
                      <span className="material-symbols-outlined text-primary text-3xl">auto_awesome</span>
                      <h2 className="font-headline-md text-headline-md text-on-surface">Create Classic Draft</h2>
                    </div>
                    <p className="text-on-surface-variant font-body-md">
                      Create a lobby and share the link with other players. They'll join automatically.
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
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                      <StepperInput
                        label="PLAYERS"
                        value={numberOfPlayers}
                        min={4}
                        max={12}
                        onChange={setNumberOfPlayers}
                      />
                      <StepperInput
                        label="PACKS / PLAYER"
                        value={packsPerPlayer}
                        min={1}
                        max={20}
                        onChange={setPacksPerPlayer}
                      />
                      <StepperInput
                        label="CARDS / PACK"
                        value={cardsPerPack}
                        min={5}
                        max={30}
                        onChange={setCardsPerPack}
                      />
                    </div>
                  </div>

                  {createError && <p className="mt-4 text-sm text-error">{createError}</p>}

                  <button
                    className="w-full mt-lg bg-primary hover:bg-primary-container text-on-primary font-bold py-4 rounded-xl border border-[color:var(--glass-border)] shadow-lg hover:brightness-110 active:scale-95 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    onClick={handleCreateLobby}
                    disabled={creating || !cubeReady}
                  >
                    <span className="material-symbols-outlined">lan</span>
                    {creating ? 'Creating…' : 'Create Lobby'}
                  </button>
                </div>
              </div>

              {/* Right Column: Find Game */}
              <div className="lg:col-span-5">
                <FindGameSection onEnterDraft={onEnterDraft} mode="classic" />
              </div>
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
        </div>
      </main>

      <Footer />
    </div>
  );
}

interface StepperInputProps {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}

function StepperInput({ label, value, min, max, onChange }: StepperInputProps) {
  return (
    <div className="flex flex-col gap-xs">
      <span className="font-label-sm text-outline">{label}</span>
      <div className="flex items-center bg-surface-container-lowest rounded-lg overflow-hidden border border-outline/20">
        <button
          className="shrink-0 px-2 py-1 hover:bg-surface-container-high text-on-surface transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
          onClick={() => onChange(Math.max(min, value - 1))}
          disabled={value <= min}
          type="button"
        >
          <span className="material-symbols-outlined text-[18px]">remove</span>
        </button>
        <input
          className="w-full min-w-0 bg-transparent text-center font-display text-[18px] text-on-surface border-none focus:ring-0"
          readOnly
          type="number"
          value={value}
        />
        <button
          className="shrink-0 px-2 py-1 hover:bg-surface-container-high text-on-surface transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
          onClick={() => onChange(Math.min(max, value + 1))}
          disabled={value >= max}
          type="button"
        >
          <span className="material-symbols-outlined text-[18px]">add</span>
        </button>
      </div>
    </div>
  );
}
