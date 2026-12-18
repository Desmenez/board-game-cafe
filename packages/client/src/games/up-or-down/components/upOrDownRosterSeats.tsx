import type { UpOrDownPlayerView } from 'shared';
import type { RosterSeat } from '../../../components/player-roster';
import { Badge } from '../../../components/ui';
import { UP_OR_DOWN_CARD_BACK } from '../art';

export function buildUpOrDownRosterSeats(view: UpOrDownPlayerView): RosterSeat[] {
  const live = view.phase !== 'game_over';
  return view.players.map((player, i) => {
    const onTurn = live && player.id === view.currentPlayerId;
    const isMe = player.id === view.myId;
    return {
      id: player.id,
      name: player.name,
      active: onTurn,
      leading: <span aria-hidden>{i + 1}</span>,
      badges: (
        <span className="flex flex-wrap items-center gap-1">
          <Badge size="sm" variant="outline">
            ≈ {player.projectedScore}
          </Badge>
          <Badge size="sm" variant="outline">
            ทิ้ง {player.discardCount}
          </Badge>
          <Badge size="sm" variant="outline">
            {isMe ? (
              <>มือ {player.handCount}</>
            ) : (
              <span className="inline-flex items-center gap-1">
                <img
                  src={UP_OR_DOWN_CARD_BACK}
                  alt=""
                  className="h-4 w-3 rounded-[2px] object-cover"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).style.visibility = 'hidden';
                  }}
                  aria-hidden
                />
                {player.handCount} ใบ
              </span>
            )}
          </Badge>
        </span>
      ),
      status: (
        <span className="text-xs text-[var(--text-muted)]">{player.columns.length}/3 คอลัมน์</span>
      ),
    };
  });
}
