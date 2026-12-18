import type { ReactNode } from 'react';
import type { SaboteurPlayerView, SaboteurTool } from 'shared';
import { SABOTEUR_TOOL_LABEL_TH } from 'shared';
import type { RosterSeat } from '../../../components/player-roster';
import { Badge } from '../../../components/ui';
import { saboteurDrawBack, saboteurRoleLabel } from '../art';

export function buildSaboteurRosterSeats(view: SaboteurPlayerView): RosterSeat[] {
  return view.playerOrder.map((id, i) => {
    const p = view.players.find((x) => x.id === id)!;
    const onTurn = view.phase === 'playing' && view.currentPlayerId === id;
    const awaiting = view.awaitingPlayerIds.includes(id);
    const badges: ReactNode[] = [];
    for (const t of p.status.brokenTools) {
      badges.push(
        <Badge key={t} size="sm" variant="outline">
          พัง{SABOTEUR_TOOL_LABEL_TH[t as SaboteurTool]}
        </Badge>,
      );
    }
    if (p.status.trapped) {
      badges.push(
        <Badge key="trap" size="sm" variant="outline">
          ติดคุก
        </Badge>,
      );
    }
    if (p.status.hasTheft) {
      badges.push(
        <Badge key="theft" size="sm" variant="outline">
          ขโมย
        </Badge>,
      );
    }
    if (p.role) {
      badges.push(
        <Badge key="role" size="sm" variant="outline">
          {saboteurRoleLabel(p.role)}
        </Badge>,
      );
    }
    if (view.edition === 'saboteur2' && p.hasGold) {
      badges.push(
        <Badge key="gold" size="sm" variant="outline">
          มีทอง
        </Badge>,
      );
    }

    return {
      id,
      name: p.name,
      active: onTurn || awaiting,
      leading: <span aria-hidden>{i + 1}</span>,
      badges: <span className="flex flex-wrap items-center gap-1">{badges}</span>,
      status: (
        <span className="inline-flex items-center gap-1 text-xs text-[var(--text-muted)]">
          <img
            src={saboteurDrawBack()}
            alt=""
            className="h-4 w-3 rounded-[2px] object-cover"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.visibility = 'hidden';
            }}
            aria-hidden
          />
          {p.handCount} ใบ
        </span>
      ),
    };
  });
}
