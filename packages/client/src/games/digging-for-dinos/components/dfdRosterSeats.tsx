import type { DiggingForDinosPlayerView } from 'shared';
import type { RosterSeat } from '../../../components/player-roster';
import { Badge } from '../../../components/ui';
import { dfdImgOnError, dfdTokenUrl } from '../art';

export function buildDfdRosterSeats(view: DiggingForDinosPlayerView, myId: string): RosterSeat[] {
  const awaiting = new Set(view.awaitingPlayerIds);
  return view.seats.map((seat) => {
    const active = awaiting.has(seat.id);
    const paleos = view.paleontologists.filter((p) => p.playerId === seat.id);
    return {
      id: seat.id,
      name: seat.name,
      active,
      leading: (
        <span className="inline-flex items-center gap-0.5">
          {paleos.map((p) => (
            <img
              key={p.id}
              src={dfdTokenUrl(p.color, p.face)}
              alt=""
              className="h-6 w-6 object-contain"
              onError={dfdImgOnError}
              aria-hidden
            />
          ))}
        </span>
      ),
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
          <Badge size="sm" variant="outline">
            {seat.completedCount}/4
          </Badge>
          <Badge size="sm" variant="outline">
            {seat.liveScore} แต้ม
          </Badge>
        </span>
      ),
      status: (
        <span className="text-xs text-[var(--text-muted)]">
          พิพิธภัณฑ์ {seat.museum.length} โครง
        </span>
      ),
      compact: (
        <span className="tabular-nums">
          {seat.liveScore}·{seat.completedCount}/4
        </span>
      ),
    };
  });
}
