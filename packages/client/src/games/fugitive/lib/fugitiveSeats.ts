import type { FugitivePlayerSeat, FugitivePlayerView } from 'shared';

export type FugitiveSeatInfo = {
  player: FugitivePlayerSeat;
  isMe: boolean;
  active: boolean;
  hand: number;
  /** null while the game is on. */
  won: boolean | null;
  status: string;
};

export const FUGITIVE_ROLE_LABEL = { fugitive: 'Fugitive', marshal: 'Marshal' } as const;

function doing(gs: FugitivePlayerView, player: FugitivePlayerSeat): string {
  if (gs.phase === 'manhunt') return 'Manhunt — กำลังทาย';
  if (gs.subphase === 'draw') return 'กำลังจั่วการ์ด';
  return player.role === 'fugitive' ? 'กำลังวาง Hideout' : 'กำลังทายที่ซ่อน';
}

export function buildFugitiveSeats(gs: FugitivePlayerView, myId: string): FugitiveSeatInfo[] {
  const live = gs.phase !== 'game_over';
  const winners = gs.gameResult?.winners ?? [];
  return gs.players.map((player) => {
    const isMe = player.id === myId;
    const active = live && player.id === gs.activePlayerId;
    const won = live ? null : winners.includes(player.id);
    const role = FUGITIVE_ROLE_LABEL[player.role];
    return {
      player,
      isMe,
      active,
      hand: isMe ? (gs.myHand?.length ?? 0) : gs.opponentHandCount,
      won,
      status:
        won === null
          ? active
            ? doing(gs, player)
            : role
          : won
            ? `${role} · ชนะ`
            : `${role} · แพ้`,
    };
  });
}
