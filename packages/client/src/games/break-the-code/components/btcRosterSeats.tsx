import type { BreakTheCodePlayerView } from 'shared';
import type { RosterSeat } from '../../../components/player-roster';
import { Badge } from '../../../components/ui';

export function buildBtcRosterSeats(view: BreakTheCodePlayerView, myId: string): RosterSeat[] {
  const awaiting = new Set(view.awaitingPlayerIds);
  return view.seats.map((seat) => {
    const active = awaiting.has(seat.id);
    return {
      id: seat.id,
      name: seat.name,
      active,
      badges: (
        <span className="flex flex-wrap items-center gap-1">
          {seat.id === myId ? (
            <Badge size="sm" variant="outline">
              คุณ
            </Badge>
          ) : null}
          {seat.id === view.firstPlayerId ? (
            <Badge size="sm" variant="outline">
              เริ่ม
            </Badge>
          ) : null}
          {seat.guessStatus === 'correct' ? (
            <Badge size="sm" variant="default">
              ถอดรหัสได้
            </Badge>
          ) : null}
          {seat.guessStatus === 'incorrect' ? (
            <Badge size="sm" variant="danger">
              เดาผิด
            </Badge>
          ) : null}
          {!seat.takingTurns && seat.guessStatus == null ? (
            <Badge size="sm" variant="outline">
              รอ
            </Badge>
          ) : null}
        </span>
      ),
      status: (
        <span className="text-xs text-[var(--text-muted)]">
          {seat.tileCount} ใบ
          {active ? ' · ตาของเขา' : ''}
        </span>
      ),
      compact: (
        <span className="tabular-nums whitespace-nowrap">
          {seat.guessStatus === 'correct'
            ? `✓ ${seat.tileCount} ใบ`
            : seat.guessStatus === 'incorrect'
              ? `✗ ${seat.tileCount} ใบ`
              : `${seat.tileCount} ใบ`}
        </span>
      ),
    };
  });
}
