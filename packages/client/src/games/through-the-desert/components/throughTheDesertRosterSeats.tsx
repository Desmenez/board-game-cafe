import type { TtdPlayerView } from 'shared';
import type { RosterSeat } from '../../../components/player-roster';
import { TTD_RIDER_HEX, TTD_RIDER_LABEL_TH } from '../art';
import { cn } from '../../../utils/cn';

export function buildThroughTheDesertRosterSeats(view: TtdPlayerView): RosterSeat[] {
  return view.players.map((p, i) => {
    const isActive =
      (view.pendingColourBans[0] === p.id ||
        (view.pendingColourBans.length === 0 && p.id === view.activePlayerId)) &&
      view.phase !== 'game_over';
    const riderLabel = TTD_RIDER_LABEL_TH[p.riderColour];

    return {
      id: p.id,
      name: p.name,
      // No `active` → no built-in «ตา» badge. Turn is the gold seat ring only.
      active: false,
      className: cn(`ttd-roster-seat--${p.riderColour}`, isActive && 'ttd-roster-seat--turn'),
      leading: (
        <span className="ttd-roster-seat-index" aria-hidden>
          {i + 1}
        </span>
      ),
      badges: (
        <span className="text-[0.7rem] tabular-nums opacity-80">
          โอเอซิส {p.oasisPoints}
          {p.waterTokenCount > 0 ? ` · น้ำ×${p.waterTokenCount}` : ''}
        </span>
      ),
      status: (
        <span className="inline-flex items-center gap-1 text-[0.7rem]">
          <span
            className="ttd-roster-dot"
            style={{ background: TTD_RIDER_HEX[p.riderColour] }}
            title={riderLabel}
            aria-hidden
          />
          สี{riderLabel}
        </span>
      ),
    };
  });
}
