import type { KingdominoPlayerView } from 'shared';
import type { RosterSeat } from '../../../components/player-roster';
import { KINGDOMINO_COLOR_HEX, KINGDOMINO_COLOR_LABEL_TH } from '../labels';

export function buildKingdominoRosterSeats(view: KingdominoPlayerView): RosterSeat[] {
  return view.players.map((p) => {
    const seatNo = Math.max(1, view.playerOrder.indexOf(p.id) + 1);
    return {
      id: p.id,
      name: p.name,
      // No built-in "ตา" badge — turn shows in the header / status rail.
      leading: (
        <span className="kd-roster-seat-index" aria-hidden>
          {seatNo}
        </span>
      ),
      status: (
        <span className="kd-roster-seat-status">
          <span
            className="kd-color-dot"
            style={{ background: KINGDOMINO_COLOR_HEX[p.color] }}
            title={KINGDOMINO_COLOR_LABEL_TH[p.color]}
            aria-label={KINGDOMINO_COLOR_LABEL_TH[p.color]}
          />
          <span className="tabular-nums">{p.scoreLive.total} แต้ม</span>
        </span>
      ),
      compact: <span className="tabular-nums">{p.scoreLive.total}</span>,
    };
  });
}
