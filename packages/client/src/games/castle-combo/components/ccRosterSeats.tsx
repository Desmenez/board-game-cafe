import type { CastleComboPlayerView } from 'shared';
import type { RosterSeat } from '../../../components/player-roster';
import { Badge } from '../../../components/ui';
import { ccImgOnError, ccTokenUrl } from '../art';

export function buildCcRosterSeats(view: CastleComboPlayerView, myId: string): RosterSeat[] {
  return view.players.map((p, i) => {
    const active = p.id === view.currentPlayerId && view.phase !== 'game_over';
    return {
      id: p.id,
      name: p.name,
      active,
      leading: <span aria-hidden>{i + 1}</span>,
      badges: (
        <span className="flex flex-wrap items-center gap-1">
          {p.id === myId ? (
            <Badge size="sm" variant="outline">
              คุณ
            </Badge>
          ) : null}
          <Badge size="sm" variant="outline">
            <img
              src={ccTokenUrl('coin-1')}
              alt=""
              className="mr-0.5 inline h-3.5 w-3.5 object-contain"
              onError={ccImgOnError}
              aria-hidden
            />
            {p.gold}
          </Badge>
          <Badge size="sm" variant="outline">
            <img
              src={ccTokenUrl('key-1')}
              alt=""
              className="mr-0.5 inline h-3.5 w-3.5 object-contain"
              onError={ccImgOnError}
              aria-hidden
            />
            {p.keys}
          </Badge>
        </span>
      ),
      status: (
        <span className="text-xs text-[var(--text-muted)]">
          ใบ {p.tableau.length}/9 · เทิร์น {p.turnsCompleted}/9
        </span>
      ),
      compact: (
        <span className="tabular-nums">
          {p.gold}g {p.keys}k
        </span>
      ),
    };
  });
}
