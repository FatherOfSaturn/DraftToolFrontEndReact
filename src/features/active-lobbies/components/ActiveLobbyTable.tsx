import {
  creatorAvatarClass,
  creatorInitial,
  type ActiveLobby,
} from '../model/activeLobbyTypes';
import { formatRelativeTime } from '../model/activeLobbyFilters';
import { DraftTypeBadge, PlayerCountMeter, VisibilityBadge } from './LobbyBadges';
import { JoinLobbyButton } from './JoinLobbyButton';

interface ActiveLobbyTableProps {
  lobbies: readonly ActiveLobby[];
  /** Load time, used to render "4m ago" labels consistently across rows. */
  now: number;
  onJoin: (lobby: ActiveLobby) => void;
}

const HEADING_CLASS =
  'py-3.5 font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider';

/** Desktop (lg+) presentation of the active lobby list. */
export function ActiveLobbyTable({ lobbies, now, onJoin }: ActiveLobbyTableProps) {
  return (
    <section className="bg-surface-container-low/70 backdrop-blur-xl border border-outline-variant/40 rounded-xl overflow-hidden shadow-[0_12px_32px_-8px_rgba(0,0,0,0.6)]">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-outline-variant/40 bg-surface-container-lowest/60">
              <th className={`${HEADING_CLASS} px-md`}>Cube Name / ID</th>
              <th className={`${HEADING_CLASS} px-sm`}>Creator</th>
              <th className={`${HEADING_CLASS} px-sm`}>Draft Type</th>
              <th className={`${HEADING_CLASS} px-sm`}>Players</th>
              <th className={`${HEADING_CLASS} px-sm`}>Created</th>
              <th className={`${HEADING_CLASS} px-sm`}>Visibility</th>
              <th className={`${HEADING_CLASS} px-md text-right`}>Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/20">
            {lobbies.map((lobby) => (
              <tr
                key={lobby.lobbyCode}
                className="hover:bg-surface-container-high/40 transition-colors group"
              >
                <td className="py-3.5 px-md">
                  <div className="flex flex-col">
                    <span className="font-body-md text-body-md font-semibold text-on-surface group-hover:text-primary transition-colors">
                      {lobby.cubeName}
                    </span>
                    <span className="font-label-sm text-label-sm text-on-surface-variant/70">
                      #{lobby.lobbyCode}
                    </span>
                  </div>
                </td>
                <td className="py-3.5 px-sm">
                  <div className="flex items-center gap-base">
                    <div
                      className={`w-6 h-6 rounded-full border flex items-center justify-center font-label-sm text-label-sm ${creatorAvatarClass(lobby.creatorName)}`}
                    >
                      {creatorInitial(lobby.creatorName)}
                    </div>
                    <span className="font-body-md text-body-md text-on-surface">
                      {lobby.creatorName}
                    </span>
                  </div>
                </td>
                <td className="py-3.5 px-sm">
                  <DraftTypeBadge draftType={lobby.draftType} />
                </td>
                <td className="py-3.5 px-sm">
                  <PlayerCountMeter
                    playerCount={lobby.playerCount}
                    maxPlayers={lobby.maxPlayers}
                  />
                </td>
                <td className="py-3.5 px-sm font-label-sm text-label-sm text-on-surface-variant">
                  {formatRelativeTime(lobby.createdAt, now)}
                </td>
                <td className="py-3.5 px-sm">
                  <VisibilityBadge visibility={lobby.visibility} />
                </td>
                <td className="py-3.5 px-md text-right">
                  <div className="inline-flex items-center gap-base">
                    <JoinLobbyButton lobby={lobby} onJoin={onJoin} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
