import type { CryptCollectorSide, CryptTreasureType } from 'shared';
import { CRYPT_REMAINS_A_RECOVER_COUNT, CRYPT_TYPE_LABEL_TH } from 'shared';

/** KS April 2018 collector abilities — Thai UI copy. */
export const CRYPT_COLLECTOR_ABILITY_TH: Record<
  CryptTreasureType,
  Record<CryptCollectorSide, string>
> = {
  idol: {
    A: 'ตอนทอยแล้วหมดแรง: หงายรูปปั้น 1 ใบเพื่อทอยลูกนั้นใหม่ (ใช้ใบที่เพิ่งได้รอบนี้ไม่ได้)',
    B: 'คนแรกที่มีรูปปั้น 2 ใบได้โบนัส 4 · คนต่อมาที่มีครบ 2 ใบได้โบนัส 2',
  },
  jewelry: {
    A: 'จบเกม มี 2 ใบขึ้นไป: นับเครื่องประดับใบที่ค่าสูงสุดซ้ำอีกครั้ง',
    B: 'จบเกม ได้ +1 ต่อเครื่องประดับทุกใบ',
  },
  manuscript: {
    A: 'จบเกม มี 3 ใบขึ้นไป: ทุกใบนับเป็น 4 แต้ม',
    B: 'เมื่อไรก็ได้: หงายคัมภีร์ 1 ใบเพื่อแอบดูการ์ดคว่ำทั้งหมดในสุสาน',
  },
  pottery: {
    A: 'จบเกม: 2 ใบ = +2 · 3 ใบ = +5 · 4 ใบขึ้นไป = +9',
    B: 'ก่อนวางคนรับใช้: หงายเครื่องปั้น 2 ใบแล้วหยิบการ์ดคว่ำ 1 ใบจากสุสาน',
  },
  remains: {
    A: `เมื่อไรก็ได้: หงายซาก 2 ใบเพื่อคืนเต๋าหมดแรง ${CRYPT_REMAINS_A_RECOVER_COUNT} ลูก`,
    B: 'จบเกม มี 4 ใบขึ้นไป: ได้โบนัส 12',
  },
  tapestry: {
    A: 'จบเกม คนที่ผลรวมค่าพรมสูงสุดได้ +5 (เสมอได้ทุกคน)',
    B: 'จบเกม คนที่มีพรม 2 ใบขึ้นไปได้โบนัส: มี 1 คน = +6 · 2 คน = +4 · 3 คน = +2 · 4 คน = 0',
  },
};

export function cryptCollectorTitle(type: CryptTreasureType, side: CryptCollectorSide): string {
  return `${CRYPT_TYPE_LABEL_TH[type]} ด้าน ${side}`;
}
