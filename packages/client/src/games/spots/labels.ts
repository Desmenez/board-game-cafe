import type { SpotsTrickDef } from 'shared';

/** Live Cloudinary trick tile size (transparent WebP). */
export const SPOTS_TRICK_ART_WIDTH = 454;
export const SPOTS_TRICK_ART_HEIGHT = 320;
export const SPOTS_TRICK_ART_ASPECT = `${SPOTS_TRICK_ART_WIDTH} / ${SPOTS_TRICK_ART_HEIGHT}`;

/**
 * Short bilingual blurbs for the left cream panel on trick art.
 * Keep tight — overlay is ~55–60% width and must clamp on mobile.
 */
const TRICK_BLURB: Record<string, { th: string; en: string }> = {
  howl: { th: 'หมา <6 จั่ว 1 · ทอย 1', en: 'Draw if under 6 · Roll 1' },
  'roll-over': { th: 'ทอยใหม่ในลาน · อาจทอย 1', en: 'Reroll yard · May roll 1' },
  walk: { th: 'ทอย 2 · อาจทอย 1', en: 'Roll 2 · May roll 1' },
  run: { th: 'ทอย 3 · อาจทอย 1 ซ้ำได้', en: 'Roll 3 · May roll 1 (repeat)' },
  fetch: { th: 'ทอย 8 · เลือกเลขเก็บ', en: 'Roll 8 · Keep one number' },
  beg: { th: 'ขนม 1 + paw หมาเทา', en: '1 treat + grey paws' },
  dig: { th: 'ปรับลูกเต๋าฝังด้วย paw', en: 'Adjust buried dice (paws)' },
  retrieve: { th: 'ทริก Retrieve', en: 'Retrieve trick' },
  track: { th: 'ทริก Track', en: 'Track trick' },
  trot: { th: 'ย้ายลูกเต๋าไปช่องอื่น', en: 'Move a die to another spot' },
  guard: { th: 'ทายเลขแล้วทอย', en: 'Name a number, then roll' },
  scavenge: { th: 'ทิ้งลูกที่น้อยกว่าลาน', en: 'Discard under yard total' },
  search: { th: 'หาเซ็ตรวม 8', en: 'Take a set totaling 8' },
  hunt: { th: 'ทริก Hunt', en: 'Hunt trick' },
  bolt: { th: 'ทอยต่อเนื่อง หยุดได้', en: 'Sequential rolls · may stop' },
  dogpile: { th: 'ทอยจากลาน + บนหมา', en: 'Roll yard + dog dice' },
  chase: { th: 'ทอยเพิ่มทีละลูก', en: 'Add one die each repeat' },
  sprint: { th: 'ทริก Sprint', en: 'Sprint trick' },
  stay: { th: 'ทริก Stay', en: 'Stay trick' },
  gobble: { th: 'ทริก Gobble', en: 'Gobble trick' },
  'play-dead': { th: 'ฝังเพื่อขนม หรือวาง', en: 'Bury for treats, or place' },
  chew: { th: 'คูณขนม แล้วได้ +1', en: 'Double treats, then +1' },
};

export function spotsTrickBlurb(def: SpotsTrickDef): { th: string; en: string } {
  return (
    TRICK_BLURB[def.id] ?? {
      th: def.steps[0]?.text ?? def.name,
      en: def.steps.map((s) => s.text).join(' · '),
    }
  );
}
