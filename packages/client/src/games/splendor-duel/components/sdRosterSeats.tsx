import {
  SD_MAX_TOKENS_IN_HAND,
  SD_TOKEN_COLORS,
  SD_VICTORY_CROWNS,
  SD_VICTORY_PRESTIGE,
  SD_VICTORY_COLOR_PRESTIGE,
  type SplendorDuelPlayerView,
} from 'shared';
import type { RosterSeat } from '../../../components/player-roster';
import { Badge } from '../../../components/ui';
import { SdToken } from './SdToken';

export function buildSdRosterSeats(view: SplendorDuelPlayerView, myId: string): RosterSeat[] {
  const activeId =
    view.phase === 'turn' ? view.currentPlayerId : (view.pending?.playerId ?? view.currentPlayerId);

  return view.players.map((seat) => {
    const tokenSummary = SD_TOKEN_COLORS.filter((c) => (seat.tokens[c] ?? 0) > 0);

    return {
      id: seat.id,
      name: seat.name,
      active: seat.id === activeId && view.phase !== 'game_over',
      leading: (
        <span className="inline-flex flex-wrap items-center gap-0.5">
          {tokenSummary.slice(0, 6).map((c) => (
            <SdToken key={c} color={c} sizeRem={1.35} count={seat.tokens[c]} />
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
          <Badge size="sm" variant="outline">
            {seat.prestige}/{SD_VICTORY_PRESTIGE} แต้ม
          </Badge>
          <Badge size="sm" variant="outline">
            มงกุฎ {seat.crowns}/{SD_VICTORY_CROWNS}
          </Badge>
          {seat.privileges > 0 ? (
            <Badge size="sm" variant="outline">
              สิทธิ์ {seat.privileges}
            </Badge>
          ) : null}
        </span>
      ),
      status: (
        <span className="text-xs text-[var(--text-muted)]">
          โทเคน {SD_TOKEN_COLORS.reduce((n, c) => n + (seat.tokens[c] ?? 0), 0)}/
          {SD_MAX_TOKENS_IN_HAND}· จอง {seat.reservedCount} · สูงสุดสี{' '}
          {Math.max(...Object.values(seat.colorPrestige))}/{SD_VICTORY_COLOR_PRESTIGE}
        </span>
      ),
      compact: (
        <span className="tabular-nums">
          {seat.prestige}·ม.{seat.crowns}
        </span>
      ),
    };
  });
}
