import type { LostCitiesPlayerView } from 'shared';
import type { RosterSeat } from '../../../components/player-roster';
import { Badge } from '../../../components/ui';
import { LOST_CITIES_CARD_BACK, LOST_CITIES_COLOUR_HEX, LOST_CITIES_COLOUR_SHORT } from '../art';

export function buildLostCitiesRosterSeats(view: LostCitiesPlayerView): RosterSeat[] {
  const live = view.phase !== 'game_over';
  return view.players.map((player, i) => {
    const onTurn = live && player.id === view.currentPlayerId && view.phase === 'playing';
    const isMe = player.id === view.myId;
    return {
      id: player.id,
      name: player.name,
      active: onTurn,
      leading: <span aria-hidden>{i + 1}</span>,
      badges: (
        <span className="flex flex-wrap items-center gap-1">
          <Badge size="sm" variant="outline">
            รวม {player.totalScore}
          </Badge>
          <Badge size="sm" variant={player.projectedRoundScore >= 0 ? 'success' : 'outline'}>
            รอบ {player.projectedRoundScore >= 0 ? '+' : ''}
            {player.projectedRoundScore}
          </Badge>
          <Badge size="sm" variant="outline">
            {isMe ? (
              <>มือ {player.handCount}</>
            ) : (
              <span className="inline-flex items-center gap-1">
                <img
                  src={LOST_CITIES_CARD_BACK}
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
        <span className="flex flex-wrap items-center gap-1" aria-label="สีเส้นทาง">
          {view.colours.map((colour) => (
            <span
              key={colour}
              className="lc-roster-dot"
              style={{ background: LOST_CITIES_COLOUR_HEX[colour] }}
              title={LOST_CITIES_COLOUR_SHORT[colour] ?? colour}
              aria-hidden
            />
          ))}
        </span>
      ),
    };
  });
}
