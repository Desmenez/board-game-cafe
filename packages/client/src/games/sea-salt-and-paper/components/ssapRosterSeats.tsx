import type { ReactNode } from 'react';
import type { SeaSaltAndPaperPlayerView } from 'shared';
import type { RosterSeat } from '../../../components/player-roster';
import { Badge } from '../../../components/ui';
import { ssapCardBack } from '../art';

export function buildSsapRosterSeats(view: SeaSaltAndPaperPlayerView): RosterSeat[] {
  return view.players.map((p, i) => {
    const onTurn = view.phase === 'playing' && p.id === view.currentPlayerId;
    const badges: ReactNode[] = [
      <Badge key="score" size="sm" variant="outline">
        รวม {p.totalScore}
      </Badge>,
    ];
    if (p.liveCardPoints != null) {
      badges.push(
        <Badge key="live" size="sm" variant="success">
          การ์ด {p.liveCardPoints}
        </Badge>,
      );
    }
    if (p.hasCoralShield) {
      badges.push(
        <Badge key="shield" size="sm" variant="outline">
          โล่ปะการัง
        </Badge>,
      );
    }
    if (p.jellyfishLocked) {
      badges.push(
        <Badge key="jelly" size="sm" variant="outline">
          ล็อก
        </Badge>,
      );
    }
    if (p.handRevealed) {
      badges.push(
        <Badge key="revealed" size="sm" variant="outline">
          เปิดมือ
        </Badge>,
      );
    }

    return {
      id: p.id,
      name: p.name,
      active: onTurn,
      leading: <span aria-hidden>{i + 1}</span>,
      badges: <span className="flex flex-wrap items-center gap-1">{badges}</span>,
      status: (
        <span className="inline-flex items-center gap-1 text-xs text-[var(--text-muted)]">
          <img
            src={ssapCardBack()}
            alt=""
            className="h-4 w-3 rounded-[2px] object-cover"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.visibility = 'hidden';
            }}
            aria-hidden
          />
          {p.handCount} ใบ · ดูโอ {p.playedDuos.length}
        </span>
      ),
    };
  });
}
