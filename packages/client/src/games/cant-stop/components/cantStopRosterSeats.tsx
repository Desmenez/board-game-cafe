import type { CSSProperties } from 'react';
import type { CantStopPlayerView } from 'shared';
import type { RosterSeat } from '../../../components/player-roster';
import { Badge } from '../../../components/ui';
import { CANT_STOP_COLOR_HEX, CANT_STOP_COLOR_LABEL } from '../art';

export function buildCantStopRosterSeats(view: CantStopPlayerView): RosterSeat[] {
  const live = view.phase !== 'game_over';
  return view.players.map((player, i) => {
    const onTurn = live && player.id === view.currentPlayerId;
    return {
      id: player.id,
      name: player.name,
      active: onTurn,
      leading: (
        <span
          className="cant-stop-roster-seat-index"
          style={
            {
              '--cs-seat': CANT_STOP_COLOR_HEX[player.color],
              color: player.color === 'yellow' ? '#1a1408' : '#fff',
              textShadow: player.color === 'yellow' ? 'none' : undefined,
            } as CSSProperties
          }
          title={CANT_STOP_COLOR_LABEL[player.color]}
          aria-label={`${i + 1} ${CANT_STOP_COLOR_LABEL[player.color]}`}
        >
          {i + 1}
        </span>
      ),
      status: (
        <Badge size="sm" variant={player.claimCount > 0 ? 'success' : 'outline'}>
          เคลม {player.claimCount}/3
        </Badge>
      ),
    };
  });
}
