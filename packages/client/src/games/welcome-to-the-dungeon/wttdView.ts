import type { WttdEquipmentId, WttdHeroClass, WttdHeroPickMode, WttdMonsterPower } from 'shared';
import { imageMap } from '../../imageMap';

export const wttdArt = imageMap.welcomeToTheDungeon;

export const WTTD_MODE_LABEL: Record<WttdHeroPickMode, string> = {
  random: 'สุ่มฮีโร่กลางโต๊ะ',
  choose: 'เลือกฮีโร่ (ไม่ตรงกัน = สุ่มจากที่เลือก)',
};

export const WTTD_HERO_TITLE: Record<WttdHeroClass, string> = {
  warrior: 'นักรบ',
  barbarian: 'คนเถื่อน',
  mage: 'นักเวท',
  rogue: 'โจร',
};

/** อธิบายแพ้ทาง (ประมูล / ไกด์) */
export const WTTD_MONSTER_WEAKNESS_HELP =
  'แต่ละมอนมีสัญลักษณ์ «แพ้ทาง» กำหนดในเกม — ถ้ามีการ์ดอุปกรณ์ที่มีสัญลักษณ์ตรงกัน จะผ่านมอนในเฟสดันเจี้ยนโดยไม่เสีย HP และการ์ดแพ้ทางไม่ถูกทิ้งจากชุด';

export function wttdEqLabel(id: WttdEquipmentId): string {
  const parts = id.split('_').slice(1);
  return parts.join(' ').replace(/-/g, ' ') || id;
}

export function wttdMonsterUrl(power: WttdMonsterPower): string {
  return wttdArt.monsterByPower[power as keyof typeof wttdArt.monsterByPower];
}
