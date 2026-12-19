import { Lock, Search } from 'lucide-react';
import type { ThirteenCluesPlayerView } from 'shared';
import type { RosterSeat } from '../../../components/player-roster';
import { Badge } from '../../../components/ui';

export function buildThirteenCluesRosterSeats(view: ThirteenCluesPlayerView): RosterSeat[] {
  const playing = view.phase === 'playing';
  const selecting = view.phase === 'mystery_selection';
  const showTokens = view.topSecretVariant && view.playerCount >= 3;
  const showGlasses = !view.isTwoPlayer;

  return view.playerOrder.flatMap((id, i) => {
    const player = view.players.find((p) => p.id === id);
    if (!player) return [];
    const onTurn = playing && player.id === view.currentPlayerId;

    return [
      {
        id: player.id,
        name: player.name,
        active: onTurn,
        leading: <span aria-hidden>{i + 1}</span>,
        compact: showGlasses ? (
          <span className="inline-flex items-center gap-0.5 text-xs">
            <Search size={11} aria-hidden />
            {player.magnifyingGlasses}
          </span>
        ) : undefined,
        badges: (
          <span className="flex flex-wrap items-center gap-1">
            {showGlasses ? (
              <Badge size="sm" variant="outline" title="แว่นขยายที่ถืออยู่">
                <span className="inline-flex items-center gap-1">
                  <Search size={12} aria-hidden />
                  {player.magnifyingGlasses}
                </span>
              </Badge>
            ) : null}
            {showTokens ? (
              <Badge
                size="sm"
                variant={player.topSecretTokens > 0 ? 'warning' : 'outline'}
                title="โทเคน Top Secret"
              >
                <span className="inline-flex items-center gap-1">
                  <Lock size={12} aria-hidden />
                  {player.topSecretTokens > 0 ? 'ลับ ×1' : 'ใช้แล้ว'}
                </span>
              </Badge>
            ) : null}
            {selecting ? (
              <Badge size="sm" variant={player.mysterySubmitted ? 'success' : 'outline'}>
                {player.mysterySubmitted ? 'เลือกปริศนาแล้ว' : 'กำลังเลือก…'}
              </Badge>
            ) : null}
          </span>
        ),
        status:
          playing && player.consultedInformantLetters.length > 0 ? (
            <span className="text-xs text-[var(--text-muted)]">
              ถามผู้ให้ข้อมูลแล้ว {player.consultedInformantLetters.length}
            </span>
          ) : undefined,
      } satisfies RosterSeat,
    ];
  });
}
