import type { CryptCollectorSide, CryptTreasureType } from 'shared';
import { CRYPT_REMAINS_A_RECOVER_COUNT, CRYPT_TYPE_LABEL_TH } from 'shared';

/** KS April 2018 collector abilities — Thai UI copy. */
export const CRYPT_COLLECTOR_ABILITY_TH: Record<
  CryptTreasureType,
  Record<CryptCollectorSide, string>
> = {
  idol: {
    A: 'ในเฟสทอย: flip รูปปั้น 1 ใบเพื่อทอยเต๋า 1 ลูกใหม่ (ใช้ใบที่ได้รอบนี้ไม่ได้)',
    B: 'คนแรกที่มีรูปปั้น 2 ใบ flip ทั้งคู่ได้โบนัส 4 · คนต่อมาที่มี ≥2 ใบได้โบนัส 2',
  },
  jewelry: {
    A: 'จบเกม มี ≥2 ใบ → นับค่า Jewelry สูงสุดซ้ำอีกครั้ง',
    B: 'จบเกม ได้ +1 ต่อ Jewelry ทุกใบ',
  },
  manuscript: {
    A: 'จบเกม มี ≥3 ใบ → ทุกใบนับเป็น 4',
    B: 'เมื่อไรก็ได้: flip คัมภีร์ 1 ใบเพื่อแอบดูการ์ดคว่ำทั้งหมดใน Crypt',
  },
  pottery: {
    A: 'จบเกม: 2 ใบ = +2 · 3 ใบ = +5 · ≥4 ใบ = +9',
    B: 'ก่อนวางคนรับใช้: flip Pottery 2 ใบแล้วหยิบการ์ดคว่ำ 1 ใบจาก Crypt',
  },
  remains: {
    A: `เมื่อไรก็ได้: flip ซาก 2 ใบเพื่อคืนเต๋าหมดแรง ${CRYPT_REMAINS_A_RECOVER_COUNT} ลูก`,
    B: 'จบเกม มี ≥4 ใบ → ได้โบนัส 12',
  },
  tapestry: {
    A: 'จบเกม คนที่ผลรวมค่าพรมสูงสุดได้ +5 (เสมอได้ทุกคน)',
    B: 'จบเกม ตามจำนวนคนที่มี ≥2 ใบ: 1 คน=+6 · 2 คน=+4 · 3 คน=+2 · 4 คน=0',
  },
};

export function cryptCollectorTitle(type: CryptTreasureType, side: CryptCollectorSide): string {
  return `${CRYPT_TYPE_LABEL_TH[type]} ด้าน ${side}`;
}
