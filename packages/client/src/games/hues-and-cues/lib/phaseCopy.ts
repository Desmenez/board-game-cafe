import type { HuesAndCuesPlayerView } from 'shared';

export function clue2Placehold(gs: HuesAndCuesPlayerView): string {
  if (gs.clue2 === '-') return 'ข้าม';
  if (gs.clue2) return gs.clue2;
  if (gs.subPhase === 'clue2') return gs.amCueGiver ? 'พิมพ์ด้านล่าง' : 'รอผู้ใบ้พิมพ์…';
  if (gs.subPhase === 'guess2' || gs.subPhase === 'reveal') return '—';
  return 'หลังทายรอบ 1 ครบ';
}

export function formatRevealPts(v: number | undefined): string {
  if (v === undefined) return '—';
  return v === 0 ? '0' : `+${v}`;
}
