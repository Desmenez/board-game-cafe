/**
 * ปกเกม (URL เต็ม) — แก้หรือเพิ่มที่นี่ที่เดียว
 * ใช้กับ GET /api/games, ข้อมูลห้อง (gameMeta), และ Discord notify
 *
 * - key ต้องตรงกับ `GameDefinition.id` ของแต่ละเกม
 * - ถ้าเว้นว่าง `''` หรือไม่ใส่ key → ใช้ค่า `thumbnail` จาก engine เป็น fallback
 */

export const GAME_THUMBNAIL_BY_ID: Partial<Record<string, string>> = {
  avalon:
    'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v1774628592/cover_pkoxtl',
  'exploding-kittens':
    'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v1774699068/cover_awa2ej',
  insider:
    'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v1775788472/cover_fucyzs.jpg',
  splendor:
    'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v1777178930/cover_tsasdb.webp',
  'sheriff-of-nottingham':
    'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v1775814353/cover_pwhivm',
  'welcome-to-the-dungeon':
    'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v1776052607/cover_llot6w',
  'ticket-to-ride': 'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/cover_ouh48b',
  flip7: 'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/cover_uj4rum',
  abracawhat:
    'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v1776529785/cover_edcqew',
  codenames:
    'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v1777557982/cover_v1euj7.jpg',
  'one-night-ultimate-werewolf':
    'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v1777643831/cover-1_k3n3lz.jpg',
  'panic-on-wall-street':
    'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/cover_klrqhw',
  'cup-the-crab':
    'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v1778991655/cover_cvy1xh',
  similo:
    'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v1779598181/cover_vhoutg.webp',
  'camel-up':
    'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v1781249764/cover_nqk5ba',
  fugitive:
    'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v1782402508/cover_vsaue7.webp',
  'love-letter':
    'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v1786415876/cover_vipl0o',
  spyfall: '',
  'sushi-go': '',
  'salem-1692':
    'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v1784276502/cover_fjtyvy',
  undercover:
    'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v1783420780/cover_srhisy.png',
  'cs-files':
    'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v1784802617/cover_yr0dib.jpg',
  'sky-team':
    'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v1784823300/cover_zjvkqa.webp',
  marrakech:
    'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v1785316733/cover_jyoobs.webp',
  skull: 'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v1786463810/cover_cscorr',
  spicy: 'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v1786499432/cover_srvw81',
  'modern-art':
    'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v1786588433/cover_w0lfcn',
  'survive-the-island':
    'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v1787884270/cover_jdq1u5',
  'hey-thats-my-fish':
    'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v1789266382/cover_dmnrg9',
  wavelength:
    'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v1789789956/cover_lxllcw.webp',
  'connect-4':
    'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v1789874848/cover_o7kqlw',
  '7-wonders-duel':
    'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/board-game-cafe/7-wonders-duel/cover',
  spots:
    'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/board-game-cafe/spots/cover',
  'cant-stop':
    'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v1797497464/board-game-cafe/cant-stop/cover',
  quoridor:
    'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v1797500529/board-game-cafe/quoridor/cover',
  'lost-cities':
    'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v1797517047/board-game-cafe/lost-cities/cover',
  'through-the-desert':
    'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v1797521035/board-game-cafe/through-the-desert/cover',
  kingdomino:
    'https://res.cloudinary.com/dpkqjlk3g/image/upload/v1797578866/board-game-cafe/kingdomino/cover.png',
  'up-or-down':
    'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v1797595474/board-game-cafe/up-or-down/cover',
  saboteur:
    'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v1797605760/board-game-cafe/saboteur/cover',
  '13-clues':
    'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v1797613448/board-game-cafe/13-clues/cover',
  'sea-salt-and-paper':
    'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v1797676156/board-game-cafe/sea-salt-and-paper/cover',
  carcassonne:
    'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v1798090409/board-game-cafe/carcassonne/cover',
  goodcritters:
    'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v1798169523/board-game-cafe/goodcritters/cover',
  '6-nimmt':
    'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v1797734609/board-game-cafe/6-nimmt/cover',
  'castle-combo':
    'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v1798212052/board-game-cafe/castle-combo/cover',
  'digging-for-dinos':
    'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v1798248838/board-game-cafe/digging-for-dinos/cover',
  solstis:
    'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v1798421215/board-game-cafe/solstis/cover.webp',
  'splendor-duel':
    'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v1798420863/board-game-cafe/splendor-duel/cover.webp',
  'break-the-code':
    'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v1798423259/board-game-cafe/break-the-code/cover',
  dixit: 'https://res.cloudinary.com/dpkqjlk3g/image/upload/v1798788427/dixit-cover.webp',
  coup: 'https://res.cloudinary.com/dpkqjlk3g/image/upload/v1798798019/coup-cover.webp',
  'nmbr-9': 'https://res.cloudinary.com/dpkqjlk3g/image/upload/v1798800374/nmbr-9-cover.webp',
  'secret-hitler':
    'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v1798800962/secret-hitler-cover.webp',
  crypt:
    'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v1798799866/crypt-cover.webp',
};

/** URL ที่จะโชว์ในแคตตาล็อก / ห้อง — ค่าใน GAME_THUMBNAIL_BY_ID ชนะถ้ามีและไม่ว่าง */
export function resolveGameThumbnail(gameId: string, engineThumbnail: string): string {
  const u = GAME_THUMBNAIL_BY_ID[gameId];
  if (typeof u === 'string' && u.trim() !== '') return u.trim();
  return engineThumbnail;
}
