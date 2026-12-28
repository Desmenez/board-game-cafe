export const SOLSTIS_BROWN_SPIRITS = [
  'trout',
  'deer',
  'bear',
  'eagle',
  'beetle',
  'dragonfly',
  'marmot',
] as const;

export const SOLSTIS_BLUE_SPIRITS = [
  'squirrel',
  'wolf',
  'bumblebee',
  'sparrow',
  'ladybug',
  'butterfly',
  'salamander',
] as const;

export const SOLSTIS_EVIL_SPIRIT = 'evil' as const;

export type SolstisBrownSpiritId = (typeof SOLSTIS_BROWN_SPIRITS)[number];
export type SolstisBlueSpiritId = (typeof SOLSTIS_BLUE_SPIRITS)[number];
export type SolstisEvilSpiritId = typeof SOLSTIS_EVIL_SPIRIT;
export type SolstisSpiritId = SolstisBrownSpiritId | SolstisBlueSpiritId | SolstisEvilSpiritId;

export type SolstisSpiritColor = 'brown' | 'blue' | 'red';

export interface SolstisSpiritDef {
  id: SolstisSpiritId;
  color: SolstisSpiritColor;
  nameEn: string;
  nameTh: string;
  effectTh: string;
  timing: 'immediate' | 'end_game' | 'special';
}

export const SOLSTIS_SPIRIT_DEFS: Readonly<Record<SolstisSpiritId, SolstisSpiritDef>> = {
  trout: {
    id: 'trout',
    color: 'brown',
    nameEn: 'Trout',
    nameTh: 'ปลาเทราต์',
    effectTh: 'รับกระเบื้องสายรุ้ง 1 แผ่นแล้ววางในพาโนรามา',
    timing: 'immediate',
  },
  deer: {
    id: 'deer',
    color: 'brown',
    nameEn: 'Deer',
    nameTh: 'กวาง',
    effectTh: 'เลือกกระเบื้องทิวทัศน์จากมือวางลงพาโนรามา — ท้ายเทิร์นจั่ว 2 แผ่น',
    timing: 'immediate',
  },
  bear: {
    id: 'bear',
    color: 'brown',
    nameEn: 'Bear',
    nameTh: 'หมี',
    effectTh: 'จั่วกระเบื้องทิวทัศน์เข้ามือทันที 1 แผ่น',
    timing: 'immediate',
  },
  eagle: {
    id: 'eagle',
    color: 'brown',
    nameEn: 'Eagle',
    nameTh: 'นกอินทรี',
    effectTh: 'สุ่มกระเบื้องทิวทัศน์จากกองจั่วไปวางในพาโนรามา',
    timing: 'immediate',
  },
  beetle: {
    id: 'beetle',
    color: 'brown',
    nameEn: 'Beetle',
    nameTh: 'ด้วง',
    effectTh: 'เลือกกระเบื้องทิวทัศน์หน้าขึ้นจากแถวแสดงไปวางในพาโนรามา (ไม่ต้องจับคู่)',
    timing: 'immediate',
  },
  dragonfly: {
    id: 'dragonfly',
    color: 'brown',
    nameEn: 'Dragonfly',
    nameTh: 'แมลงปอ',
    effectTh: 'สุ่มกระเบื้องจากมือคู่แข่งไปวางในพาโนรามา — คู่แข่งจั่วทดแทนถ้ายังมีกอง',
    timing: 'immediate',
  },
  marmot: {
    id: 'marmot',
    color: 'brown',
    nameEn: 'Marmot',
    nameTh: 'มาร์มอต',
    effectTh: 'จบเทิร์นนี้แล้วเล่นอีกหนึ่งเทิร์นเต็ม',
    timing: 'immediate',
  },
  squirrel: {
    id: 'squirrel',
    color: 'blue',
    nameEn: 'Squirrel',
    nameTh: 'กระรอก',
    effectTh: 'ก่อนคิดคะแนน นำกระเบื้องที่เหลือในมือทั้งหมดวางลงพาโนรามา (ไม่สร้างวิญญาณใหม่)',
    timing: 'end_game',
  },
  wolf: {
    id: 'wolf',
    color: 'blue',
    nameEn: 'Wolf',
    nameTh: 'หมาป่า',
    effectTh: '+1 ต่อกลุ่มกระเบื้องทิวทัศน์แยกกัน (รวมกลุ่มแผ่นเดียว)',
    timing: 'end_game',
  },
  bumblebee: {
    id: 'bumblebee',
    color: 'blue',
    nameEn: 'Bumblebee',
    nameTh: 'ผึ้งบัมเบิลบี',
    effectTh: '+1 ต่อวิญญาณพื้นน้ำตาลในพาโนรามา',
    timing: 'end_game',
  },
  sparrow: {
    id: 'sparrow',
    color: 'blue',
    nameEn: 'Sparrow',
    nameTh: 'นกกระจอก',
    effectTh: '+1 ต่อวิญญาณพื้นน้ำเงินอื่นในพาโนรามา (ไม่นับตัวเอง)',
    timing: 'end_game',
  },
  ladybug: {
    id: 'ladybug',
    color: 'blue',
    nameEn: 'Ladybug',
    nameTh: 'เต่าทอง',
    effectTh: '+1 ต่อไอคอนไฟที่ยังไม่ติดในพาโนรามา',
    timing: 'end_game',
  },
  butterfly: {
    id: 'butterfly',
    color: 'blue',
    nameEn: 'Butterfly',
    nameTh: 'ผีเสื้อ',
    effectTh: '+1 ต่อไอคอนไฟที่ติดแล้วในพาโนรามา',
    timing: 'end_game',
  },
  salamander: {
    id: 'salamander',
    color: 'blue',
    nameEn: 'Salamander',
    nameTh: 'ซาลาแมนเดอร์',
    effectTh: '+1 ต่อกระเบื้องสายรุ้งในพาโนรามาทั้งหมด',
    timing: 'end_game',
  },
  evil: {
    id: 'evil',
    color: 'red',
    nameEn: 'Evil Spirit',
    nameTh: 'วิญญาณชั่วร้าย',
    effectTh:
      'เมื่อจั่วได้พร้อมวิญญาณอื่น ให้เก็บทั้งคู่ — ครั้งถัดไปที่เจอวิญญาณใหม่ ส่งให้คู่แข่ง ก่อนคิดคะแนน คู่แข่งเลือกวิญญาณที่ถูกทับ (ทั้งคู่ไม่มีดาว)',
    timing: 'special',
  },
};

export function allNormalSpiritIds(includeEvil: boolean): SolstisSpiritId[] {
  const ids: SolstisSpiritId[] = [...SOLSTIS_BROWN_SPIRITS, ...SOLSTIS_BLUE_SPIRITS];
  if (includeEvil) ids.push(SOLSTIS_EVIL_SPIRIT);
  return ids;
}

export function isBrownSpirit(id: SolstisSpiritId): id is SolstisBrownSpiritId {
  return (SOLSTIS_BROWN_SPIRITS as readonly string[]).includes(id);
}

export function isBlueSpirit(id: SolstisSpiritId): id is SolstisBlueSpiritId {
  return (SOLSTIS_BLUE_SPIRITS as readonly string[]).includes(id);
}
