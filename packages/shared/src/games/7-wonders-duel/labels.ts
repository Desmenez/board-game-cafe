/** Bilingual copy for Progress tokens (base game only). */
export type SwdProgressTooltipCopy = {
  /** English display name (matches token.name). */
  nameEn: string;
  /** Thai display name. */
  nameTh: string;
  /** Official base-game effect, as implemented by the engine. */
  effectTh: string;
};

export const SWD_PROGRESS_TOOLTIPS: Readonly<Record<string, SwdProgressTooltipCopy>> = {
  agriculture: {
    nameEn: 'Agriculture',
    nameTh: 'การเกษตร',
    effectTh: 'รับ 6 เหรียญทันที + 4 แต้มชัยชนะตอนจบเกม',
  },
  architecture: {
    nameEn: 'Architecture',
    nameTh: 'สถาปัตยกรรม',
    effectTh: 'สร้าง Wonder ในอนาคตใช้ทรัพยากรน้อยลง 2 ชิ้น (เลือกได้ทุกครั้ง)',
  },
  economy: {
    nameEn: 'Economy',
    nameTh: 'เศรษฐกิจ',
    effectTh: 'เมื่อคู่แข่งซื้อทรัพยากรจากธนาคาร เงินค่า trade จะมาเข้ากระเป๋าคุณแทน',
  },
  law: {
    nameEn: 'Law',
    nameTh: 'กฎหมาย',
    effectTh: 'นับเป็นสัญลักษณ์วิทยาศาสตร์ 1 อัน (Law)',
  },
  masonry: {
    nameEn: 'Masonry',
    nameTh: 'งานก่อสร้าง',
    effectTh: 'สร้างการ์ดสีน้ำเงิน (Civilian) ในอนาคตใช้ทรัพยากรน้อยลง 2 ชิ้น',
  },
  mathematics: {
    nameEn: 'Mathematics',
    nameTh: 'คณิตศาสตร์',
    effectTh: 'ตอนจบเกมได้ 3 แต้มต่อ Progress token แต่ละอันที่มี (รวมอันนี้)',
  },
  philosophy: {
    nameEn: 'Philosophy',
    nameTh: 'ปรัชญา',
    effectTh: '7 แต้มชัยชนะตอนจบเกม',
  },
  strategy: {
    nameEn: 'Strategy',
    nameTh: 'ยุทธศาสตร์',
    effectTh: 'การ์ดทหารที่สร้างใหม่หลังจากนี้ ขยับ conflict pawn เพิ่มอีก 1 ช่อง',
  },
  theology: {
    nameEn: 'Theology',
    nameTh: 'เทววิทยา',
    effectTh: 'Wonder ที่สร้างในอนาคตทั้งหมดได้ผล Play Again (เล่นต่ออีกเทิร์น)',
  },
  urbanism: {
    nameEn: 'Urbanism',
    nameTh: 'นคราภิวัตน์',
    effectTh: 'รับ 6 เหรียญทันที + ทุกครั้งที่สร้างฟรีผ่าน chain (สัญลักษณ์เชื่อมโยง) ได้ 4 เหรียญ',
  },
};

export function getSwdProgressTooltip(tokenId: string): SwdProgressTooltipCopy | null {
  return SWD_PROGRESS_TOOLTIPS[tokenId] ?? null;
}
