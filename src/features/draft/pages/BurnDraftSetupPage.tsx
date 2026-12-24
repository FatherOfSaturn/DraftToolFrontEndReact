import { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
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
import { packOutcome } from '../model/burnStats';
import type { BurnRemainderPolicy } from '../model/burnGameTypes';

interface BurnDraftSetupPageProps {
  onEnterDraft: (gameID: string, playerName: string) => void;
}

type PolicyInput = 'burn_extras' | 'draft_extras';

export function BurnDraftSetupPage({ onEnterDraft }: BurnDraftSetupPageProps) {
  const { account } = useAuth();
  const [searchParams] = useSearchParams();

  // Setup form state
  const [cubeID, setCubeID] = useState(() => searchParams.get('cubeID') ?? '');
  const [yourName, setYourName] = useState('');
  const [cubeSize, setCubeSize] = useState(540);
  const [numberOfPlayers, setNumberOfPlayers] = useState(4);
  const [packsPerPlayer, setPacksPerPlayer] = useState(3);
  const [cardsPerPack, setCardsPerPack] = useState(15);
  const [cardsDraftedPerPack, setCardsDraftedPerPack] = useState(2);
  const [cardsBurnedPerPack, setCardsBurnedPerPack] = useState(1);
  const [remainderPolicy, setRemainderPolicy] = useState<PolicyInput>('burn_extras');
  const [privateLobby, setPrivateLobby] = useState(false);
  const [passkey, setPasskey] = useState('');
  const [passkeyError, setPasskeyError] = useState<string | null>(null);

  // Autofill your name from the account once it loads (async).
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

  // The cube size is authoritative from the cube lookup; the field is read-only.
  useEffect(() => {
    if (cubeLookup.status === 'success' && cubeLookup.cube) {
      setCubeSize(cubeLookup.cube.cardCount);
    }
  }, [cubeLookup.status, cubeLookup.cube]);

  // ---- Live calculator + validation (mirrors the standalone burn-calculator) ----
  const closedPolicy: BurnRemainderPolicy =
    remainderPolicy === 'draft_extras' ? 'DRAFT_EXTRAS' : 'BURN_EXTRAS';

  const calc = useMemo(() => {
    const outcome = packOutcome(cardsPerPack, cardsDraftedPerPack, cardsBurnedPerPack, closedPolicy);
    const numberOfPacks = numberOfPlayers * packsPerPlayer;
    const distributed = numberOfPacks * cardsPerPack;
    const coverage = cubeSize > 0 ? Math.min(100, (distributed / cubeSize) * 100) : 0;
    const cycle = cardsDraftedPerPack + cardsBurnedPerPack;
    const fullCycles = cycle > 0 ? Math.floor(cardsPerPack / cycle) : 0;
    const remainder = cycle > 0 ? cardsPerPack % cycle : cardsPerPack;

    return {
      outcome,
      numberOfPacks,
      distributed,
      cubeSize,
      coverage,
      fullCycles,
      remainder,
      perPlayerDrafted: outcome.drafted * packsPerPlayer,
      perPlayerBurned: outcome.burned * packsPerPlayer,
      tableDrafted: outcome.drafted * numberOfPacks,
      tableBurned: outcome.burned * numberOfPacks,
      tableLeft: outcome.leftover * numberOfPacks,
    };
  }, [cardsPerPack, cardsDraftedPerPack, cardsBurnedPerPack, closedPolicy, numberOfPlayers, packsPerPlayer, cubeSize]);

  const errors = useMemo(() => {
    const e: Record<string, string> = {};
    const trimmedCube = cubeID.trim();
    if (!trimmedCube) e.cubeID = 'Cube ID is required.';
    else if (!/^[A-Za-z0-9._-]{1,64}$/.test(trimmedCube)) {
      e.cubeID = 'Use 1–64 letters, digits, dots, underscores or dashes.';
    }
    if (!yourName.trim()) e.yourName = 'Your name is required.';
    if (!Number.isInteger(cubeSize) || cubeSize < 1) e.cubeSize = 'Cube size must be at least 1.';
    if (numberOfPlayers < 2 || numberOfPlayers > 12) e.players = 'Choose 2–12 players.';
    if (packsPerPlayer < 1 || packsPerPlayer > 30) e.packsPerPlayer = 'Choose 1–30 packs per player.';
    if (cardsPerPack < 1 || cardsPerPack > 25) e.cardsPerPack = 'Choose 1–25 cards per pack.';
    if (cardsDraftedPerPack < 1) e.cardsDraftedPerPack = 'Draft at least 1 card per turn.';
    if (cardsBurnedPerPack < 0) e.cardsBurnedPerPack = 'Burn count cannot be negative.';
    if (cardsDraftedPerPack + cardsBurnedPerPack > cardsPerPack) {
      e.quota = 'Draft + burn per turn cannot exceed cards per pack.';
    }
    if (cardsDraftedPerPack + cardsBurnedPerPack < 1) {
      e.quota = 'Set at least one draft or burn per turn.';
    }
    if (calc.distributed > cubeSize) {
      e.cubeSizeFit = `Not enough cards! This draft needs ${calc.distributed.toLocaleString()} but the cube only has ${cubeSize.toLocaleString()}.`;
    }
    if (!e.cubeID && cubeLookup.status === 'error' && cubeLookup.error) {
      e.cubeLookup = cubeLookup.error;
    }
    return e;
  }, [
    cubeID,
    yourName,
    cubeSize,
    numberOfPlayers,
    packsPerPlayer,
    cardsPerPack,
    cardsDraftedPerPack,
    cardsBurnedPerPack,
    calc.distributed,
    cubeLookup.status,
    cubeLookup.error,
  ]);

  const errorList = Object.values(errors);
  const isValid = errorList.length === 0 && cubeReady;

  async function handleCreateLobby() {
    if (!cubeReady) {
      setCreateError('Look up a valid cube before creating the lobby.');
      return;
    }
    if (!isValid) {
      setCreateError('Fix the highlighted fields before creating the lobby.');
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
        draftType: 'burn',
        config: {
          cubeID: cubeID.trim(),
          ...(cubeLookup.cube ? { cubeName: cubeLookup.cube.cubeName } : {}),
          packsPerPlayer,
          cardsPerPack,
          cardsDraftedPerPack,
          cardsBurnedPerPack,
          remainderPolicy,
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
  const validTone = calc.distributed <= cubeSize;

  return (
    <div className="min-h-screen flex flex-col font-body-md">
      <Header />

      <main className="flex-grow pt-24 pb-xl relative">
        <div className="max-w-[1200px] mx-auto relative z-10 px-margin-mobile md:px-margin-desktop">
          <section className="text-center mb-xl">
            <h1 className="font-display text-display mb-4 text-on-surface">Burn Draft</h1>
            <p className="font-body-lg text-body-lg text-on-surface-variant max-w-2xl mx-auto">
              A rotisserie with a twist: on every turn you draft cards and burn the rest of your
              picks. Tune the numbers below and watch the outcome update live before you open the
              lobby.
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
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-lg items-start">
              {/* Left Column: Create Lobby */}
              <div className="lg:col-span-7 flex flex-col gap-lg">
                <div className="glass-panel p-lg rounded-xl flex flex-col">
                  <div className="mb-6">
                    <div className="flex items-center gap-3 mb-2">
                      <span className="material-symbols-outlined text-primary text-3xl">local_fire_department</span>
                      <h2 className="font-headline-md text-headline-md text-on-surface">Create Burn Draft</h2>
                    </div>
                    <p className="text-on-surface-variant font-body-md">
                      Create a lobby and share the link with other players. They'll join automatically.
                    </p>
                  </div>

                  <div className="space-y-6">
                    <LabeledTextField
                      label="CUBE ID"
                      placeholder="visitor"
                      value={cubeID}
                      onChange={setCubeID}
                      tooltip={CUBE_ID_TOOLTIP}
                      error={errors.cubeID ?? cubeLookup.error}
                      hint={cubeLookup.status === 'success' ? <CubeLookupHint lookup={cubeLookup} /> : null}
                      status={cubeLookupFieldStatus(cubeLookup)}
                    />
                    <LabeledTextField
                      label={account ? 'YOUR NAME (AUTO-POPULATED)' : 'YOUR NAME'}
                      placeholder="Your name"
                      value={yourName}
                      onChange={setYourName}
                      error={errors.yourName ?? room.joinError}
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
                      <NumberInput
                        label="CUBE SIZE"
                        value={cubeSize}
                        min={1}
                        max={100000}
                        onChange={setCubeSize}
                        error={errors.cubeSize}
                        disabled
                        tooltip="Read from the cube after the Cube ID is verified. Used for the coverage bar and to check the draft fits within the cube."
                      />
                      <StepperInput
                        label="PLAYERS"
                        value={numberOfPlayers}
                        min={2}
                        max={12}
                        onChange={setNumberOfPlayers}
                        error={errors.players}
                        tooltip="Number of players in the draft (2–12). Each player is dealt one pack per generation."
                      />
                      <StepperInput
                        label="PACKS / PLAYER"
                        value={packsPerPlayer}
                        min={1}
                        max={30}
                        onChange={setPacksPerPlayer}
                        error={errors.packsPerPlayer}
                        tooltip="How many packs each player is dealt. Total packs = players × packs per player."
                      />
                      <StepperInput
                        label="CARDS / PACK"
                        value={cardsPerPack}
                        min={1}
                        max={25}
                        onChange={setCardsPerPack}
                        error={errors.cardsPerPack}
                        tooltip="How many cards are in each pack (1–25)."
                      />
                      <StepperInput
                        label="DRAFT / TURN"
                        value={cardsDraftedPerPack}
                        min={1}
                        max={Math.max(1, cardsPerPack)}
                        onChange={setCardsDraftedPerPack}
                        error={errors.cardsDraftedPerPack}
                        tooltip="How many cards each player drafts from the pack they hold on a turn."
                      />
                      <StepperInput
                        label="BURN / TURN"
                        value={cardsBurnedPerPack}
                        min={0}
                        max={Math.max(0, cardsPerPack)}
                        onChange={setCardsBurnedPerPack}
                        error={errors.cardsBurnedPerPack}
                        tooltip="How many cards each player burns from the held pack on a turn. Burned cards leave the draft."
                      />
                    </div>

                    <div>
                      <div className="flex items-center gap-1.5 mb-2">
                        <span className="font-label-sm text-outline">REMAINDER POLICY</span>
                        <HelpTooltip
                          text="What happens on the final partial turn, when fewer than the draft + burn quotas remain: burn the leftovers or draft them."
                          label="Remainder policy"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <PolicyButton
                          active={remainderPolicy === 'burn_extras'}
                          title="Burn extras"
                          description="Partial final turn: burn the leftovers."
                          icon="local_fire_department"
                          tone="burn"
                          onClick={() => setRemainderPolicy('burn_extras')}
                        />
                        <PolicyButton
                          active={remainderPolicy === 'draft_extras'}
                          title="Draft extras"
                          description="Partial final turn: draft the leftovers."
                          icon="content_copy"
                          tone="draft"
                          onClick={() => setRemainderPolicy('draft_extras')}
                        />
                      </div>
                      {errors.quota && <p className="mt-2 text-sm text-error">{errors.quota}</p>}
                    </div>
                  </div>

                  {createError && <p className="mt-4 text-sm text-error">{createError}</p>}

                  <button
                    className="w-full mt-lg bg-primary hover:bg-primary-container text-on-primary font-bold py-4 rounded-xl border border-[color:var(--glass-border)] shadow-lg hover:brightness-110 active:scale-95 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    onClick={handleCreateLobby}
                    disabled={creating || !isValid}
                  >
                    <span className="material-symbols-outlined">lan</span>
                    {creating ? 'Creating…' : 'Create Lobby'}
                  </button>
                </div>
              </div>

              {/* Right Column: Live Results + Find Game */}
              <div className="lg:col-span-5 flex flex-col gap-lg">
                <BurnCalculatorPanel calc={calc} validTone={validTone} errors={errorList} />
                <FindGameSection onEnterDraft={onEnterDraft} mode="burn" />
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

interface CalcSummary {
  outcome: { drafted: number; burned: number; leftover: number };
  numberOfPacks: number;
  distributed: number;
  cubeSize: number;
  coverage: number;
  fullCycles: number;
  remainder: number;
  perPlayerDrafted: number;
  perPlayerBurned: number;
  tableDrafted: number;
  tableBurned: number;
  tableLeft: number;
}

function BurnCalculatorPanel({
  calc,
  validTone,
  errors,
}: {
  calc: CalcSummary;
  validTone: boolean;
  errors: string[];
}) {
  return (
    <div className="glass-panel p-lg rounded-xl flex flex-col gap-md">
      <div className="flex items-center gap-3">
        <span className="material-symbols-outlined text-secondary text-3xl">calculate</span>
        <h2 className="font-headline-md text-headline-md text-on-surface">Live Results</h2>
      </div>

      <div>
        <div className="flex items-center justify-between mb-1">
          <span className="font-label-sm text-on-surface-variant">CUBE COVERAGE</span>
          <span className={`font-display text-[22px] ${validTone ? 'text-primary' : 'text-error'}`}>
            {calc.coverage.toFixed(1)}%
          </span>
        </div>
        <div className="h-3 bg-surface-variant rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-300 ${validTone ? 'bg-primary' : 'bg-error'}`}
            style={{ width: `${calc.coverage}%` }}
          />
        </div>
        <p className="mt-1 font-label-sm text-on-surface-variant">
          {calc.distributed.toLocaleString()} of {calc.cubeSize.toLocaleString()} cards distributed
          {' · '}
          {calc.numberOfPacks.toLocaleString()} packs
          {calc.tableDrafted + calc.tableBurned > 0
            ? ` · ${(calc.tableDrafted + calc.tableBurned).toLocaleString()} cards consumed`
            : ''}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <StatTile label="DRAFTED / PACK" value={calc.outcome.drafted} tone="draft" />
        <StatTile label="BURNED / PACK" value={calc.outcome.burned} tone="burn" />
        <StatTile label="DRAFTED / PLAYER" value={calc.perPlayerDrafted} tone="draft" />
        <StatTile label="BURNED / PLAYER" value={calc.perPlayerBurned} tone="burn" />
      </div>

      <div className="rounded-lg border border-outline-variant/20 overflow-hidden">
        <table className="w-full text-sm">
          <tbody>
            <SummaryRow label="Cards distributed (table)" value={calc.distributed} />
            <SummaryRow label="Cards drafted (table)" value={calc.tableDrafted} />
            <SummaryRow label="Cards burned (table)" value={calc.tableBurned} />
            <SummaryRow label="Cards left in packs" value={calc.tableLeft} />
            <SummaryRow label="Full cycles per pack" value={calc.fullCycles} />
            <SummaryRow label="Cards in final partial turn" value={calc.remainder} />
          </tbody>
        </table>
      </div>

      {errors.length > 0 ? (
        <div className="rounded-lg border border-error/40 bg-error/10 p-3">
          <p className="font-label-md text-error flex items-center gap-1 mb-1">
            <span className="material-symbols-outlined text-[18px]">error</span>
            Fix these before starting:
          </p>
          <ul className="list-disc list-inside space-y-0.5 text-sm text-error/90">
            {errors.map((message) => (
              <li key={message}>{message}</li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="rounded-lg border border-primary/40 bg-primary/10 p-3 flex items-center gap-2">
          <span className="material-symbols-outlined text-primary text-[18px]">check_circle</span>
          <p className="font-label-md text-primary">Configuration looks good.</p>
        </div>
      )}
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: number }) {
  return (
    <tr className="border-b border-outline-variant/10 last:border-b-0">
      <td className="py-1.5 px-3 text-on-surface-variant">{label}</td>
      <td className="py-1.5 px-3 text-right font-bold text-on-surface">{value.toLocaleString()}</td>
    </tr>
  );
}

function StatTile({ label, value, tone }: { label: string; value: number; tone: 'draft' | 'burn' }) {
  const toneClass = tone === 'burn' ? 'text-error' : 'text-primary';
  return (
    <div className="bg-surface-container-lowest rounded-lg p-3 border border-outline-variant/20">
      <div className="font-label-sm text-label-sm text-on-surface-variant">{label}</div>
      <div className={`font-display text-[24px] ${toneClass}`}>{value.toLocaleString()}</div>
    </div>
  );
}

function HelpTooltip({ text, label }: { text: string; label?: string }) {
  const buttonRef = useRef<HTMLSpanElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number; width: number } | null>(null);

  function show() {
    const rect = buttonRef.current?.getBoundingClientRect();
    if (!rect) return;
    const width = Math.min(280, window.innerWidth - 16);
    const centered = rect.left + rect.width / 2 - width / 2;
    const left = Math.max(8, Math.min(centered, window.innerWidth - width - 8));
    setPos({ left, top: rect.bottom + 8, width });
  }

  function hide() {
    setPos(null);
  }

  return (
    <>
      <span
        ref={buttonRef}
        role="button"
        tabIndex={0}
        aria-label={label ? `About ${label}` : 'More information'}
        onMouseEnter={show}
        onMouseLeave={hide}
        onFocus={show}
        onBlur={hide}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            if (pos) hide();
            else show();
          }
        }}
        className="inline-flex items-center text-on-surface-variant hover:text-primary cursor-help"
      >
        <span className="material-symbols-outlined text-[16px]">help</span>
      </span>
      {pos &&
        createPortal(
          <div
            className="fixed z-[100] px-3 py-2 bg-surface-container-high text-on-surface text-label-sm rounded-lg border border-outline-variant/30 shadow-lg pointer-events-none"
            style={{ left: pos.left, top: pos.top, width: pos.width }}
          >
            {text}
          </div>,
          document.body
        )}
    </>
  );
}

function PolicyButton({
  active,
  title,
  description,
  icon,
  tone,
  onClick,
}: {
  active: boolean;
  title: string;
  description: string;
  icon: string;
  tone: 'draft' | 'burn';
  onClick: () => void;
}) {
  const activeClass =
    tone === 'burn'
      ? 'border-error bg-error/10 text-error'
      : 'border-primary bg-primary/10 text-primary';
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`text-left rounded-lg border-2 p-3 transition-all ${
        active ? activeClass : 'border-outline-variant/30 text-on-surface-variant hover:border-primary/40'
      }`}
    >
      <span className="flex items-center gap-1 font-label-md">
        <span className="material-symbols-outlined text-[18px]">{icon}</span>
        {title}
      </span>
      <span className="block mt-1 text-[11px] leading-tight opacity-80">{description}</span>
    </button>
  );
}

interface StepperInputProps {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  error?: string;
  tooltip?: string;
}

function StepperInput({ label, value, min, max, onChange, error, tooltip }: StepperInputProps) {
  const invalid = Boolean(error);
  return (
    <div className="flex flex-col gap-xs">
      <div className="flex items-center gap-1.5">
        <span className="font-label-sm text-outline">{label}</span>
        {tooltip && <HelpTooltip text={tooltip} label={label} />}
      </div>
      <div
        className={`flex items-center bg-surface-container-lowest rounded-lg overflow-hidden border ${
          invalid ? 'border-error' : 'border-outline/20'
        }`}
      >
        <button
          className="px-2 py-1 hover:bg-surface-container-high text-on-surface transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
          onClick={() => onChange(Math.max(min, value - 1))}
          disabled={value <= min}
          type="button"
        >
          <span className="material-symbols-outlined text-[18px]">remove</span>
        </button>
        <input
          className="w-full bg-transparent text-center font-display text-[18px] text-on-surface border-none focus:ring-0"
          readOnly
          type="number"
          value={value}
        />
        <button
          className="px-2 py-1 hover:bg-surface-container-high text-on-surface transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
          onClick={() => onChange(Math.min(max, value + 1))}
          disabled={value >= max}
          type="button"
        >
          <span className="material-symbols-outlined text-[18px]">add</span>
        </button>
      </div>
      {error && <span className="text-[11px] text-error leading-tight">{error}</span>}
    </div>
  );
}

interface NumberInputProps {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  error?: string;
  tooltip?: string;
  disabled?: boolean;
}

function NumberInput({ label, value, min, max, onChange, error, tooltip, disabled }: NumberInputProps) {
  const invalid = Boolean(error);
  return (
    <div className="flex flex-col gap-xs">
      <div className="flex items-center gap-1.5">
        <span className={`font-label-sm ${disabled ? 'text-on-surface-variant/60' : 'text-outline'}`}>{label}</span>
        {tooltip && <HelpTooltip text={tooltip} label={label} />}
      </div>
      <input
        className={`w-full bg-surface-container-lowest rounded-lg px-3 py-2 font-display text-[18px] focus:outline-hidden input-glow transition-all border ${
          invalid ? 'border-error' : 'border-outline/20'
        } ${disabled ? 'text-on-surface-variant/60 cursor-not-allowed opacity-70' : 'text-on-surface'}`}
        type="number"
        min={min}
        max={max}
        value={Number.isNaN(value) ? '' : value}
        disabled={disabled}
        onChange={(e) => {
          const next = Math.floor(Number(e.target.value));
          onChange(Number.isNaN(next) ? min : next);
        }}
      />
      {error && <span className="text-[11px] text-error leading-tight">{error}</span>}
    </div>
  );
}
