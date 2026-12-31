import type { ExplodingKittensPlayerView } from 'shared';
import { getPlayerFrontRowBadges, type FrontRowBadge } from './playerBadges';

type EkPlayer = ExplodingKittensPlayerView['players'][number];

export type EkSeatInfo = {
  player: EkPlayer;
  /** 1-based place in turn order. */
  order: number;
  isMe: boolean;
  active: boolean;
  /** One line: what this player is doing. */
  status: string;
  badges: FrontRowBadge[];
};

export function buildEkSeats(gs: ExplodingKittensPlayerView, myId: string): EkSeatInfo[] {
  return gs.players.map((player, index) => {
    const active = player.alive && player.id === gs.currentPlayerId && gs.phase !== 'game_over';
    let status = `ถือ ${player.handCount} ใบ`;
    if (!player.alive) status = 'ระเบิดแล้ว';
    else if (gs.phase === 'game_over') status = player.id === gs.winnerId ? 'ผู้ชนะ' : status;
    else if (active)
      status = player.pendingTurns > 1 ? `กำลังเล่น · อีก ${player.pendingTurns} ตา` : 'กำลังเล่น';
    return {
      player,
      order: index + 1,
      isMe: player.id === myId,
      active,
      status,
      badges: getPlayerFrontRowBadges(gs, player.id, player.alive),
    };
  });
}
