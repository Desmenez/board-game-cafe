import type { DvhPlayerView } from 'shared';
import { DVH_ROLE_LABEL_TH } from 'shared';
import type { RosterSeat } from '../../../components/player-roster';
import { Badge } from '../../../components/ui';

export function buildDvhRosterSeats(view: DvhPlayerView): RosterSeat[] {
  const live = view.phase !== 'game_over';
  return view.seats.map((seat) => {
    const onTurn =
      live &&
      view.awaitingPlayerIds.includes(seat.id) &&
      (view.phase === 'turn' || view.phase === 'drawn' || view.phase === 'effect');
    const isDracula = seat.role === 'dracula';
    return {
      id: seat.id,
      name: seat.name,
      active: onTurn,
      leading: (
        <span aria-hidden className="text-[0.65rem] font-bold">
          {isDracula ? 'D' : 'VH'}
        </span>
      ),
      badges: (
        <span className="flex flex-wrap items-center gap-1">
          <Badge size="sm" variant={isDracula ? 'danger' : 'success'}>
            {DVH_ROLE_LABEL_TH[seat.role]}
          </Badge>
          {isDracula ? (
            <Badge size="sm" variant="outline">
              HP {view.draculaHp}
            </Badge>
          ) : null}
          {onTurn ? (
            <Badge size="sm" variant="warning">
              ตาของตน
            </Badge>
          ) : null}
        </span>
      ),
      status: view.endCalled ? (
        <span className="text-xs text-[var(--text-muted)]">เรียกจบรอบแล้ว</span>
      ) : undefined,
    };
  });
}
