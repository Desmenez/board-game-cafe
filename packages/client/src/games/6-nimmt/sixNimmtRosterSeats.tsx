import type { SixNimmtPlayerView } from 'shared';
import type { RosterSeat } from '../../components/player-roster';
import { Badge } from '../../components/ui';
import { SIX_NIMMT_BULLHEAD, SIX_NIMMT_CARD_BACK } from './art';

export function buildSixNimmtRosterSeats(view: SixNimmtPlayerView): RosterSeat[] {
  const live = view.phase !== 'game_over';
  return view.players.map((player, i) => {
    const choosing = live && view.phase === 'choose_row' && player.id === view.choosingPlayerId;
    const selecting =
      live && view.phase === 'select_card' && !player.hasSelected && view.pendingQueue.length === 0;
    const active = choosing || selecting;
    return {
      id: player.id,
      name: player.name,
      active,
      leading: <span aria-hidden>{i + 1}</span>,
      badges: (
        <span className="flex flex-wrap items-center gap-1">
          <Badge size="sm" variant="outline">
            <span className="inline-flex items-center gap-1">
              <img
                src={SIX_NIMMT_BULLHEAD}
                alt=""
                className="h-3.5 w-3.5 object-contain"
                aria-hidden
              />
              {player.totalPenalty}
            </span>
          </Badge>
          <Badge size="sm" variant="outline">
            รอบ +{player.roundPenalty}
          </Badge>
          <Badge size="sm" variant="outline">
            {player.id === view.myId ? (
              <>มือ {player.handCount}</>
            ) : (
              <span className="inline-flex items-center gap-1">
                <img
                  src={SIX_NIMMT_CARD_BACK}
                  alt=""
                  className="h-4 w-3 rounded-[2px] object-cover"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).style.visibility = 'hidden';
                  }}
                  aria-hidden
                />
                {player.handCount}
                {view.phase === 'select_card' && view.pendingQueue.length === 0
                  ? player.hasSelected
                    ? ' ✓'
                    : ' …'
                  : ''}
              </span>
            )}
          </Badge>
        </span>
      ),
      status: (
        <span className="text-xs text-[var(--text-muted)]">
          {choosing
            ? 'เลือกแถว'
            : selecting
              ? 'กำลังเลือก'
              : player.hasSelected && view.phase === 'select_card'
                ? 'เลือกแล้ว'
                : `กองวัว ${player.roundBullPileCount}`}
        </span>
      ),
    };
  });
}
