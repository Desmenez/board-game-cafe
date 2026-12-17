import type { QuoridorPlayerView } from 'shared';
import type { RosterSeat } from '../../../components/player-roster';
import { Badge } from '../../../components/ui';
import { QUORIDOR_COLOR_HEX, QUORIDOR_COLOR_LABEL, QUORIDOR_SEAT_LABEL } from '../art';

export function buildQuoridorRosterSeats(view: QuoridorPlayerView): RosterSeat[] {
  const live = view.phase !== 'game_over';
  return view.players.map((player) => {
    const onTurn = live && player.id === view.currentPlayerId;
    return {
      id: player.id,
      name: player.name,
      active: onTurn,
      leading: (
        <span
          className="inline-block size-3.5 shrink-0 rounded-full border border-black/30"
          style={{ background: QUORIDOR_COLOR_HEX[player.color] }}
          aria-hidden
        />
      ),
      badges: onTurn ? (
        <Badge size="sm" variant="success">
          เทิร์นนี้
        </Badge>
      ) : null,
      status: (
        <span className="flex flex-wrap items-center gap-1">
          <Badge size="sm" variant="outline">
            {QUORIDOR_COLOR_LABEL[player.color]}
          </Badge>
          <Badge size="sm" variant="outline">
            {QUORIDOR_SEAT_LABEL[player.seat]}
          </Badge>
          <Badge size="sm" variant={player.wallsLeft > 0 ? 'outline' : 'danger'}>
            กำแพง {player.wallsLeft}
          </Badge>
        </span>
      ),
    };
  });
}
