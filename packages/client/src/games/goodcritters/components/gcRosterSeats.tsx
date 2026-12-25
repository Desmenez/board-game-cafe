import type { GoodCrittersPlayerView } from 'shared';
import type { RosterSeat } from '../../../components/player-roster';
import { Badge } from '../../../components/ui';
import { gcBossRingUrl, gcCritterLabel, gcImgOnError, gcStandeeUrl } from '../art';

export function buildGcRosterSeats(view: GoodCrittersPlayerView, myId: string): RosterSeat[] {
  const awaiting = new Set(view.awaitingPlayerIds);
  return view.seats.map((seat) => {
    const active = awaiting.has(seat.id);
    return {
      id: seat.id,
      name: seat.name,
      active,
      leading: (
        <img
          src={gcStandeeUrl(seat.critterId)}
          alt={gcCritterLabel(seat.critterId)}
          className="h-7 w-auto object-contain"
          onError={gcImgOnError}
        />
      ),
      badges: (
        <span className="flex flex-wrap items-center gap-1">
          {seat.isBoss ? (
            <Badge size="sm" variant="default">
              <img
                src={gcBossRingUrl()}
                alt=""
                className="mr-1 inline h-3.5 w-3.5 object-contain"
                onError={gcImgOnError}
                aria-hidden
              />
              Boss
            </Badge>
          ) : null}
          <Badge size="sm" variant="outline">
            Stash {seat.stashCount}
          </Badge>
          {view.options.payoffs ? (
            <Badge size="sm" variant="outline">
              Payoff {seat.payoffCount}
            </Badge>
          ) : null}
          {seat.lockedIn ? (
            <Badge size="sm" variant="outline">
              ล็อกแล้ว
            </Badge>
          ) : null}
          {seat.id === myId ? (
            <Badge size="sm" variant="outline">
              คุณ
            </Badge>
          ) : null}
        </span>
      ),
      status: seat.threatTargetId ? (
        <span className="text-xs text-[var(--text-muted)]">
          Threat → {view.seats.find((s) => s.id === seat.threatTargetId)?.name ?? '…'}
        </span>
      ) : (
        <span className="text-xs text-[var(--text-muted)]">{gcCritterLabel(seat.critterId)}</span>
      ),
    };
  });
}
