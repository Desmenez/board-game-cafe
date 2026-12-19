import type { LoveLetterCard, LoveLetterRole } from 'shared';
import { imageMap } from '../../../imageMap';

export const CARD_LABEL: Record<LoveLetterRole, string> = {
  guard: 'Guard (1)',
  priest: 'Priest (2)',
  baron: 'Baron (3)',
  handmaid: 'Handmaid (4)',
  prince: 'Prince (5)',
  king: 'King (6)',
  countess: 'Countess (7)',
  princess: 'Princess (8)',
};

export const CARD_IMAGE: Record<LoveLetterRole, string> = imageMap.loveLetter.cards;
export const CARD_BACK_URL = imageMap.loveLetter.backCard;

export function loveLetterCardImage(card: LoveLetterCard): string {
  return CARD_IMAGE[card.role] ?? '';
}

export function roleLabel(role: LoveLetterRole): string {
  return CARD_LABEL[role];
}

export const ROLE_NAME: Record<LoveLetterRole, string> = {
  guard: 'Guard',
  priest: 'Priest',
  baron: 'Baron',
  handmaid: 'Handmaid',
  prince: 'Prince',
  king: 'King',
  countess: 'Countess',
  princess: 'Princess',
};

/** Classic deck, high rank first — matches the in-game card numbers. */
export const GUIDE_ROLES_HIGH_TO_LOW: LoveLetterRole[] = [
  'princess',
  'countess',
  'king',
  'prince',
  'handmaid',
  'baron',
  'priest',
  'guard',
];

/** Thai reference-card lines, in the same short style as the printed aid. */
export const ROLE_GUIDE_TH: Record<LoveLetterRole, string> = {
  princess: 'ออกจากรอบถ้าเล่นหรือทิ้งการ์ดนี้',
  countess: 'ต้องเล่นถ้ามี King หรือ Prince ในมือ',
  king: 'สลับมือกับผู้เล่นอื่น',
  prince: 'ให้เป้าหมายทิ้งมือแล้วจั่วใหม่ (เลือกตัวเองได้)',
  handmaid: 'กันเอฟเฟกต์จากการ์ดอื่นจนถึงตาถัดไปของคุณ',
  baron: 'เปรียบมือ — คนที่เลขต่ำกว่าออกจากรอบ',
  priest: 'ดูการ์ดในมือของผู้เล่นอื่น',
  guard: 'ทายการ์ดในมือ (ห้ามทาย Guard)',
};

const TARGET_ROLES: ReadonlySet<LoveLetterRole> = new Set([
  'guard',
  'priest',
  'baron',
  'prince',
  'king',
]);

/** True when playing this card will open a target/guess modal instead of resolving immediately. */
export function loveLetterPlayOpensChoice(
  card: LoveLetterCard,
  players: { id: string; inRound: boolean; handmaidProtected: boolean }[],
  myId: string,
): boolean {
  if (!TARGET_ROLES.has(card.role)) return false;
  if (card.role === 'prince') {
    const unprotected = players.filter((p) => p.inRound && !p.handmaidProtected);
    if (unprotected.length > 0) return true;
    return players.some((p) => p.id === myId && p.inRound);
  }
  return players.some((p) => p.inRound && !p.handmaidProtected && p.id !== myId);
}

/** Short Thai copy for target / effect prompts */
export const ROLE_EFFECT_HINT: Record<LoveLetterRole, string> = {
  guard: 'เลือกผู้เล่น แล้วทายเลขการ์ดในมือ (ห้ามทาย 1)',
  priest: 'เลือกผู้เล่นเพื่อแอบดูการ์ดในมือ',
  baron: 'เลือกผู้เล่นเพื่อเปรียบเลขในมือ — คนที่ต่ำกว่าออกจากรอบ',
  handmaid: 'ป้องกันเอฟเฟกต์จากผู้เล่นอื่นจนถึงตาคุณครั้งถัดไป',
  prince: 'บังคับให้เป้าหมายทิ้งมือแล้วจั่วใหม่ (เลือกตัวเองได้)',
  king: 'สลับมือกับการ์ดของเป้าหมาย',
  countess: 'ทิ้ง Countess — ต้องเล่นถ้ามี King หรือ Prince ในมือ',
  princess: 'ถ้าทิ้ง Princess คุณออกจากรอบทันที',
};
