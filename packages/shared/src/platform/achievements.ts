/**
 * Achievement catalog + rule helpers.
 * Definitions live in code; unlock rows live in Postgres (`achievement_unlocks`).
 *
 * Game reward tracks own their cosmetic metadata here as the source of truth.
 * The title / icon / chip / nameplate catalogs derive game rewards from these
 * entries, so thresholds, labels, copy, and media URLs cannot drift apart.
 */

const DEFAULT_NAMEPLATE_ID = 'default';
const NO_COSMETIC_ID = 'none';

const CLOUDINARY_IMAGE = 'https://res.cloudinary.com/dpkqjlk3g/image/upload';
const CLOUDINARY_VIDEO = 'https://res.cloudinary.com/dpkqjlk3g/video/upload';

export type CosmeticReward =
  | { type: 'nameplate'; id: string }
  | { type: 'title'; id: string }
  | { type: 'icon'; id: string }
  | { type: 'chip'; id: string };

export interface RewardCosmeticDef {
  label: string;
  gameId: string;
  theme?: string;
  motion?: 'static' | 'animated';
  imageUrl?: string;
  videoUrl?: string;
}

export type AchievementLeafRule =
  | { kind: 'wins'; count: number; gameId?: string }
  | { kind: 'matches_played'; count: number; gameId?: string };

/**
 * Atomic stats rule, or `any` (OR) of leaf rules — e.g. win 1 OR play 2.
 */
export type AchievementRule =
  | AchievementLeafRule
  | { kind: 'any'; rules: readonly AchievementLeafRule[] };

/** Game track tier: win `wins` times OR play `wins * 2` matches of that game. */
export function gameWinOrPlayRule(gameId: string, wins: number): AchievementRule {
  return {
    kind: 'any',
    rules: [
      { kind: 'wins', count: wins, gameId },
      { kind: 'matches_played', count: wins * 2, gameId },
    ],
  };
}

/** Thai copy for {@link gameWinOrPlayRule}. */
export function gameWinOrPlayDescription(gameName: string, wins: number): string {
  return `ชนะ ${gameName} ${wins} ครั้ง หรือเล่น ${wins * 2} เกม`;
}

/** Primary win threshold for UI badges (ignores play-only rules). */
export function achievementWinThreshold(rule: AchievementRule): number | null {
  if (rule.kind === 'wins') return rule.count;
  if (rule.kind === 'any') {
    const win = rule.rules.find((r) => r.kind === 'wins');
    return win?.count ?? null;
  }
  return null;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  reward: CosmeticReward;
  rule: AchievementRule;
  /** Present for game reward tracks; consumed by cosmetic catalogs. */
  cosmetic?: RewardCosmeticDef;
}

export interface GameRewardAchievementDef extends AchievementDef {
  cosmetic: RewardCosmeticDef;
}

/** Stats derived from persisted `match_players` (and optional current match). */
export interface AchievementStats {
  wins: number;
  matchesPlayed: number;
  /** wins / matches for a single gameId when needed */
  winsByGame?: Readonly<Record<string, number>>;
  matchesByGame?: Readonly<Record<string, number>>;
}

/**
 * Marrakech progression — canonical definitions for both achievements and
 * their cosmetic catalog entries.
 */
export const MARRAKECH_REWARD_TRACK: readonly GameRewardAchievementDef[] = [
  {
    id: 'marrakech-wins-1',
    title: 'เจ้าพ่อค้าพรม',
    description: gameWinOrPlayDescription('Marrakech', 1),
    reward: { type: 'title', id: 'marrakech-carpet-mogul' },
    rule: gameWinOrPlayRule('marrakech', 1),
    cosmetic: {
      label: 'เจ้าพ่อค้าพรม',
      gameId: 'marrakech',
    },
  },
  {
    id: 'marrakech-wins-2',
    title: 'Zarcev',
    description: gameWinOrPlayDescription('Marrakech', 2),
    reward: { type: 'icon', id: 'marrakech-zarcev' },
    rule: gameWinOrPlayRule('marrakech', 2),
    cosmetic: {
      label: 'Zarcev',
      gameId: 'marrakech',
      imageUrl: `${CLOUDINARY_IMAGE}/q_auto/f_auto/v1785915453/icon_n8azoj.webp`,
    },
  },
  {
    id: 'marrakech-wins-3',
    title: 'พรม Marrakech',
    description: gameWinOrPlayDescription('Marrakech', 3),
    reward: { type: 'nameplate', id: 'marrakech-plate-1' },
    rule: gameWinOrPlayRule('marrakech', 3),
    cosmetic: {
      label: 'พรม Marrakech',
      gameId: 'marrakech',
      theme: 'marrakech',
      motion: 'static',
      imageUrl: `${CLOUDINARY_IMAGE}/q_auto/f_auto/v1785856692/plate-1_umbqqj.jpg`,
    },
  },
  {
    id: 'marrakech-wins-4',
    title: 'ชิปพรม Marrakech',
    description: gameWinOrPlayDescription('Marrakech', 4),
    reward: { type: 'chip', id: 'marrakech-carpet-chip' },
    rule: gameWinOrPlayRule('marrakech', 4),
    cosmetic: {
      label: 'ชิปพรม Marrakech',
      gameId: 'marrakech',
      theme: 'marrakech',
      imageUrl: `${CLOUDINARY_IMAGE}/q_auto/f_auto/v1785915457/chip_o3u2uc.jpg`,
    },
  },
  {
    id: 'marrakech-wins-5',
    title: 'พรม Marrakech (เคลื่อนไหว)',
    description: gameWinOrPlayDescription('Marrakech', 5),
    reward: { type: 'nameplate', id: 'marrakech-plate-2' },
    rule: gameWinOrPlayRule('marrakech', 5),
    cosmetic: {
      label: 'พรม Marrakech (เคลื่อนไหว)',
      gameId: 'marrakech',
      theme: 'marrakech',
      motion: 'animated',
      videoUrl: `${CLOUDINARY_VIDEO}/q_auto/v1785897424/plate-2_s9dmeq.mp4`,
    },
  },
] as const;

/** Exploding Kittens progression rewards. */
export const EXPLODING_KITTENS_REWARD_TRACK: readonly GameRewardAchievementDef[] = [
  {
    id: 'exploding-kittens-wins-1',
    title: 'บ้านบึ้ม!!!',
    description: gameWinOrPlayDescription('Exploding Kittens', 1),
    reward: { type: 'title', id: 'exploding-kittens-house-boom' },
    rule: gameWinOrPlayRule('exploding-kittens', 1),
    cosmetic: {
      label: 'บ้านบึ้ม!!!',
      gameId: 'exploding-kittens',
    },
  },
  {
    id: 'exploding-kittens-wins-2',
    title: 'ไอคอน Exploding Kittens',
    description: gameWinOrPlayDescription('Exploding Kittens', 2),
    reward: { type: 'icon', id: 'exploding-kittens-icon' },
    rule: gameWinOrPlayRule('exploding-kittens', 2),
    cosmetic: {
      label: 'ไอคอน Exploding Kittens',
      gameId: 'exploding-kittens',
      imageUrl: `${CLOUDINARY_IMAGE}/q_auto/f_auto/v1785895927/icon_xvaaya`,
    },
  },
  {
    id: 'exploding-kittens-wins-3',
    title: 'ป้ายชื่อ Exploding Kittens',
    description: gameWinOrPlayDescription('Exploding Kittens', 3),
    reward: { type: 'nameplate', id: 'exploding-kittens-plate-1' },
    rule: gameWinOrPlayRule('exploding-kittens', 3),
    cosmetic: {
      label: 'ป้ายชื่อ Exploding Kittens',
      gameId: 'exploding-kittens',
      theme: 'exploding-kittens',
      motion: 'static',
      imageUrl: `${CLOUDINARY_IMAGE}/q_auto/f_auto/v1785895927/plate-1_uaz7yx`,
    },
  },
  {
    id: 'exploding-kittens-wins-4',
    title: 'ชิป Exploding Kittens',
    description: gameWinOrPlayDescription('Exploding Kittens', 4),
    reward: { type: 'chip', id: 'exploding-kittens-chip' },
    rule: gameWinOrPlayRule('exploding-kittens', 4),
    cosmetic: {
      label: 'ชิป Exploding Kittens',
      gameId: 'exploding-kittens',
      theme: 'exploding-kittens',
      imageUrl: `${CLOUDINARY_IMAGE}/q_auto/f_auto/v1785895927/chip_ylcrhs`,
    },
  },
  {
    id: 'exploding-kittens-wins-5',
    title: 'ป้ายชื่อ Exploding Kittens 2',
    description: gameWinOrPlayDescription('Exploding Kittens', 5),
    reward: { type: 'nameplate', id: 'exploding-kittens-plate-2' },
    rule: gameWinOrPlayRule('exploding-kittens', 5),
    cosmetic: {
      label: 'ป้ายชื่อ Exploding Kittens 2',
      gameId: 'exploding-kittens',
      theme: 'exploding-kittens',
      motion: 'animated',
      videoUrl: `${CLOUDINARY_VIDEO}/q_auto/v1785895927/plate-2_t9hiof.mp4`,
    },
  },
] as const;

/** Camel Up progression rewards. */
export const CAMEL_UP_REWARD_TRACK: readonly GameRewardAchievementDef[] = [
  {
    id: 'camel-up-wins-1',
    title: 'อูฐนี้ไม่หยุดวิ่ง!',
    description: gameWinOrPlayDescription('Camel Up', 1),
    reward: { type: 'title', id: 'camel-up-house-boom' },
    rule: gameWinOrPlayRule('camel-up', 1),
    cosmetic: {
      label: 'อูฐนี้ไม่หยุดวิ่ง!',
      gameId: 'camel-up',
    },
  },
  {
    id: 'camel-up-wins-2',
    title: 'ไอคอน Camel Up',
    description: gameWinOrPlayDescription('Camel Up', 2),
    reward: { type: 'icon', id: 'camel-up-icon' },
    rule: gameWinOrPlayRule('camel-up', 2),
    cosmetic: {
      label: 'ไอคอน Camel Up',
      gameId: 'camel-up',
      imageUrl: `${CLOUDINARY_IMAGE}/q_auto/f_auto/v1793436674/camel-up-icon`,
    },
  },
  {
    id: 'camel-up-wins-3',
    title: 'ป้ายชื่อ Camel Up',
    description: gameWinOrPlayDescription('Camel Up', 3),
    reward: { type: 'nameplate', id: 'camel-up-plate-1' },
    rule: gameWinOrPlayRule('camel-up', 3),
    cosmetic: {
      label: 'ป้ายชื่อ Camel Up',
      gameId: 'camel-up',
      theme: 'camel-up',
      motion: 'static',
      imageUrl: `${CLOUDINARY_IMAGE}/q_auto/f_auto/v1793436674/camel-up-plate-1`,
    },
  },
  {
    id: 'camel-up-wins-4',
    title: 'ชิป Camel Up',
    description: gameWinOrPlayDescription('Camel Up', 4),
    reward: { type: 'chip', id: 'camel-up-chip' },
    rule: gameWinOrPlayRule('camel-up', 4),
    cosmetic: {
      label: 'ชิป Camel Up',
      gameId: 'camel-up',
      theme: 'camel-up',
      imageUrl: `${CLOUDINARY_IMAGE}/q_auto/f_auto/v1793436675/camel-up-chip`,
    },
  },
  {
    id: 'camel-up-wins-5',
    title: 'ป้ายชื่อ Camel Up 2',
    description: gameWinOrPlayDescription('Camel Up', 5),
    reward: { type: 'nameplate', id: 'camel-up-plate-2' },
    rule: gameWinOrPlayRule('camel-up', 5),
    cosmetic: {
      label: 'ป้ายชื่อ Camel Up 2',
      gameId: 'camel-up',
      theme: 'camel-up',
      motion: 'animated',
      videoUrl: `${CLOUDINARY_VIDEO}/q_auto/v1793436956/camel-up-plate-2.mp4`,
    },
  },
] as const;

/** Ticket to Ride progression rewards. */
export const TICKET_TO_RIDE_REWARD_TRACK: readonly GameRewardAchievementDef[] = [
  {
    id: 'ticket-to-ride-wins-1',
    title: 'ปู๊น ปู๊น ฉึกกะฉัก',
    description: gameWinOrPlayDescription('Ticket to Ride', 1),
    reward: { type: 'title', id: 'ticket-to-ride-toot-toot' },
    rule: gameWinOrPlayRule('ticket-to-ride', 1),
    cosmetic: {
      label: 'ปู๊น ปู๊น ฉึกกะฉัก',
      gameId: 'ticket-to-ride',
    },
  },
  {
    id: 'ticket-to-ride-wins-2',
    title: 'ไอคอน Ticket to Ride',
    description: gameWinOrPlayDescription('Ticket to Ride', 2),
    reward: { type: 'icon', id: 'ticket-to-ride-icon' },
    rule: gameWinOrPlayRule('ticket-to-ride', 2),
    cosmetic: {
      label: 'ไอคอน Ticket to Ride',
      gameId: 'ticket-to-ride',
      imageUrl: `${CLOUDINARY_IMAGE}/q_auto/f_auto/v1786069053/icon_o8spif`,
    },
  },
  {
    id: 'ticket-to-ride-wins-3',
    title: 'ป้ายชื่อ Ticket to Ride',
    description: gameWinOrPlayDescription('Ticket to Ride', 3),
    reward: { type: 'nameplate', id: 'ticket-to-ride-plate-1' },
    rule: gameWinOrPlayRule('ticket-to-ride', 3),
    cosmetic: {
      label: 'ป้ายชื่อ Ticket to Ride',
      gameId: 'ticket-to-ride',
      theme: 'ticket-to-ride',
      motion: 'static',
      imageUrl: `${CLOUDINARY_IMAGE}/q_auto/f_auto/v1786069053/plate-1_pkuakr`,
    },
  },
  {
    id: 'ticket-to-ride-wins-4',
    title: 'ชิป Ticket to Ride',
    description: gameWinOrPlayDescription('Ticket to Ride', 4),
    reward: { type: 'chip', id: 'ticket-to-ride-chip' },
    rule: gameWinOrPlayRule('ticket-to-ride', 4),
    cosmetic: {
      label: 'ชิป Ticket to Ride',
      gameId: 'ticket-to-ride',
      theme: 'ticket-to-ride',
      imageUrl: `${CLOUDINARY_IMAGE}/q_auto/f_auto/v1786069053/chip_luovcq`,
    },
  },
  {
    id: 'ticket-to-ride-wins-5',
    title: 'ป้ายชื่อ Ticket to Ride 2',
    description: gameWinOrPlayDescription('Ticket to Ride', 5),
    reward: { type: 'nameplate', id: 'ticket-to-ride-plate-2' },
    rule: gameWinOrPlayRule('ticket-to-ride', 5),
    cosmetic: {
      label: 'ป้ายชื่อ Ticket to Ride 2',
      gameId: 'ticket-to-ride',
      theme: 'ticket-to-ride',
      motion: 'animated',
      videoUrl: `${CLOUDINARY_VIDEO}/q_auto/v1786069053/plate-2_nqrodl.mp4`,
    },
  },
] as const;

/** CS Files progression rewards. */
export const CS_FILES_REWARD_TRACK: readonly GameRewardAchievementDef[] = [
  {
    id: 'cs-files-wins-1',
    title: 'ใครคือฆาตกร?',
    description: gameWinOrPlayDescription('CS Files', 1),
    reward: { type: 'title', id: 'cs-files-whodunit' },
    rule: gameWinOrPlayRule('cs-files', 1),
    cosmetic: {
      label: 'ใครคือฆาตกร?',
      gameId: 'cs-files',
    },
  },
  {
    id: 'cs-files-wins-2',
    title: 'ไอคอน CS Files',
    description: gameWinOrPlayDescription('CS Files', 2),
    reward: { type: 'icon', id: 'cs-files-icon' },
    rule: gameWinOrPlayRule('cs-files', 2),
    cosmetic: {
      label: 'ไอคอน CS Files',
      gameId: 'cs-files',
      imageUrl: `${CLOUDINARY_IMAGE}/q_auto/f_auto/v1786071183/icon_a0noiq`,
    },
  },
  {
    id: 'cs-files-wins-3',
    title: 'ป้ายชื่อ CS Files',
    description: gameWinOrPlayDescription('CS Files', 3),
    reward: { type: 'nameplate', id: 'cs-files-plate-1' },
    rule: gameWinOrPlayRule('cs-files', 3),
    cosmetic: {
      label: 'ป้ายชื่อ CS Files',
      gameId: 'cs-files',
      theme: 'cs-files',
      motion: 'static',
      imageUrl: `${CLOUDINARY_IMAGE}/q_auto/f_auto/v1786071183/plate-1_o7zrli`,
    },
  },
  {
    id: 'cs-files-wins-4',
    title: 'ชิป CS Files',
    description: gameWinOrPlayDescription('CS Files', 4),
    reward: { type: 'chip', id: 'cs-files-chip' },
    rule: gameWinOrPlayRule('cs-files', 4),
    cosmetic: {
      label: 'ชิป CS Files',
      gameId: 'cs-files',
      theme: 'cs-files',
      imageUrl: `${CLOUDINARY_IMAGE}/q_auto/f_auto/v1786071183/chip_r8kf83`,
    },
  },
  {
    id: 'cs-files-wins-5',
    title: 'ป้ายชื่อ CS Files 2',
    description: gameWinOrPlayDescription('CS Files', 5),
    reward: { type: 'nameplate', id: 'cs-files-plate-2' },
    rule: gameWinOrPlayRule('cs-files', 5),
    cosmetic: {
      label: 'ป้ายชื่อ CS Files 2',
      gameId: 'cs-files',
      theme: 'cs-files',
      motion: 'animated',
      videoUrl: `${CLOUDINARY_VIDEO}/q_auto/v1786071183/plate-2_aj7gc8.mp4`,
    },
  },
] as const;

/** Undercover progression rewards. */
export const UNDERCOVER_REWARD_TRACK: readonly GameRewardAchievementDef[] = [
  {
    id: 'undercover-wins-1',
    title: 'ตะกวดลอกคราบ',
    description: gameWinOrPlayDescription('Undercover', 1),
    reward: { type: 'title', id: 'undercover-shed-skin' },
    rule: gameWinOrPlayRule('undercover', 1),
    cosmetic: {
      label: 'ตะกวดลอกคราบ',
      gameId: 'undercover',
    },
  },
  {
    id: 'undercover-wins-2',
    title: 'ไอคอน Undercover',
    description: gameWinOrPlayDescription('Undercover', 2),
    reward: { type: 'icon', id: 'undercover-icon' },
    rule: gameWinOrPlayRule('undercover', 2),
    cosmetic: {
      label: 'ไอคอน Undercover',
      gameId: 'undercover',
      imageUrl: `${CLOUDINARY_IMAGE}/q_auto/f_auto/v1786237582/icon_tbobqz`,
    },
  },
  {
    id: 'undercover-wins-3',
    title: 'ป้ายชื่อ Undercover',
    description: gameWinOrPlayDescription('Undercover', 3),
    reward: { type: 'nameplate', id: 'undercover-plate-1' },
    rule: gameWinOrPlayRule('undercover', 3),
    cosmetic: {
      label: 'ป้ายชื่อ Undercover',
      gameId: 'undercover',
      theme: 'undercover',
      motion: 'static',
      imageUrl: `${CLOUDINARY_IMAGE}/q_auto/f_auto/v1786237582/plate-1_xd5abe`,
    },
  },
  {
    id: 'undercover-wins-4',
    title: 'ชิป Undercover',
    description: gameWinOrPlayDescription('Undercover', 4),
    reward: { type: 'chip', id: 'undercover-chip' },
    rule: gameWinOrPlayRule('undercover', 4),
    cosmetic: {
      label: 'ชิป Undercover',
      gameId: 'undercover',
      theme: 'undercover',
      imageUrl: `${CLOUDINARY_IMAGE}/q_auto/f_auto/v1786237582/chip_mtyvgr`,
    },
  },
  {
    id: 'undercover-wins-5',
    title: 'ป้ายชื่อ Undercover 2',
    description: gameWinOrPlayDescription('Undercover', 5),
    reward: { type: 'nameplate', id: 'undercover-plate-2' },
    rule: gameWinOrPlayRule('undercover', 5),
    cosmetic: {
      label: 'ป้ายชื่อ Undercover 2',
      gameId: 'undercover',
      theme: 'undercover',
      motion: 'animated',
      videoUrl: `${CLOUDINARY_VIDEO}/q_auto/v1786237582/plate-2_wzsfvj.mp4`,
    },
  },
] as const;

/** Similo progression rewards. */
export const SIMILO_REWARD_TRACK: readonly GameRewardAchievementDef[] = [
  {
    id: 'similo-wins-1',
    title: 'ทายสิฉันคือใคร?',
    description: gameWinOrPlayDescription('Similo', 1),
    reward: { type: 'title', id: 'similo-guess-who' },
    rule: gameWinOrPlayRule('similo', 1),
    cosmetic: {
      label: 'ทายสิฉันคือใคร?',
      gameId: 'similo',
    },
  },
  {
    id: 'similo-wins-2',
    title: 'ไอคอน Similo',
    description: gameWinOrPlayDescription('Similo', 2),
    reward: { type: 'icon', id: 'similo-icon' },
    rule: gameWinOrPlayRule('similo', 2),
    cosmetic: {
      label: 'ไอคอน Similo',
      gameId: 'similo',
      imageUrl: `${CLOUDINARY_IMAGE}/q_auto/f_auto/v1786286539/icon1_sj1qht`,
    },
  },
  {
    id: 'similo-wins-3',
    title: 'ป้ายชื่อ Similo',
    description: gameWinOrPlayDescription('Similo', 3),
    reward: { type: 'nameplate', id: 'similo-plate-1' },
    rule: gameWinOrPlayRule('similo', 3),
    cosmetic: {
      label: 'ป้ายชื่อ Similo',
      gameId: 'similo',
      theme: 'similo',
      motion: 'static',
      imageUrl: `${CLOUDINARY_IMAGE}/q_auto/f_auto/v1786286539/plate-1_sqapoo`,
    },
  },
  {
    id: 'similo-wins-4',
    title: 'ชิป Similo',
    description: gameWinOrPlayDescription('Similo', 4),
    reward: { type: 'chip', id: 'similo-chip' },
    rule: gameWinOrPlayRule('similo', 4),
    cosmetic: {
      label: 'ชิป Similo',
      gameId: 'similo',
      theme: 'similo',
      imageUrl: `${CLOUDINARY_IMAGE}/q_auto/f_auto/v1786286539/chip_fmzv4r`,
    },
  },
  {
    id: 'similo-wins-5',
    title: 'ป้ายชื่อ Similo 2',
    description: gameWinOrPlayDescription('Similo', 5),
    reward: { type: 'nameplate', id: 'similo-plate-2' },
    rule: gameWinOrPlayRule('similo', 5),
    cosmetic: {
      label: 'ป้ายชื่อ Similo 2',
      gameId: 'similo',
      theme: 'similo',
      motion: 'animated',
      videoUrl: `${CLOUDINARY_VIDEO}/q_auto/v1786286539/plate-2_xflybq.mp4`,
    },
  },
] as const;

/** Splendor progression rewards. */
export const SPLENDOR_REWARD_TRACK: readonly GameRewardAchievementDef[] = [
  {
    id: 'splendor-wins-1',
    title: 'ยิ้มนี้มีเพชร',
    description: gameWinOrPlayDescription('Splendor', 1),
    reward: { type: 'title', id: 'splendor-gem-smile' },
    rule: gameWinOrPlayRule('splendor', 1),
    cosmetic: {
      label: 'ยิ้มนี้มีเพชร',
      gameId: 'splendor',
    },
  },
  {
    id: 'splendor-wins-2',
    title: 'ไอคอน Splendor',
    description: gameWinOrPlayDescription('Splendor', 2),
    reward: { type: 'icon', id: 'splendor-icon' },
    rule: gameWinOrPlayRule('splendor', 2),
    cosmetic: {
      label: 'ไอคอน Splendor',
      gameId: 'splendor',
      imageUrl: `${CLOUDINARY_IMAGE}/q_auto/f_auto/v1793415238/icon_pj6tn7`,
    },
  },
  {
    id: 'splendor-wins-3',
    title: 'ป้ายชื่อ Splendor',
    description: gameWinOrPlayDescription('Splendor', 3),
    reward: { type: 'nameplate', id: 'splendor-plate-1' },
    rule: gameWinOrPlayRule('splendor', 3),
    cosmetic: {
      label: 'ป้ายชื่อ Splendor',
      gameId: 'splendor',
      theme: 'splendor',
      motion: 'static',
      imageUrl: `${CLOUDINARY_IMAGE}/q_auto/f_auto/v1793415238/plate-1_w7kisx`,
    },
  },
  {
    id: 'splendor-wins-4',
    title: 'ชิป Splendor',
    description: gameWinOrPlayDescription('Splendor', 4),
    reward: { type: 'chip', id: 'splendor-chip' },
    rule: gameWinOrPlayRule('splendor', 4),
    cosmetic: {
      label: 'ชิป Splendor',
      gameId: 'splendor',
      theme: 'splendor',
      imageUrl: `${CLOUDINARY_IMAGE}/q_auto/f_auto/v1793415238/chip_cqnndy`,
    },
  },
  {
    id: 'splendor-wins-5',
    title: 'ป้ายชื่อ Splendor 2',
    description: gameWinOrPlayDescription('Splendor', 5),
    reward: { type: 'nameplate', id: 'splendor-plate-2' },
    rule: gameWinOrPlayRule('splendor', 5),
    cosmetic: {
      label: 'ป้ายชื่อ Splendor 2',
      gameId: 'splendor',
      theme: 'splendor',
      motion: 'animated',
      videoUrl: `${CLOUDINARY_VIDEO}/q_auto/v1793415245/plate-2_bv9e2c.mp4`,
    },
  },
] as const;

function cosmeticImageUrl(versionedId: string): string {
  return `${CLOUDINARY_IMAGE}/q_auto/f_auto/${versionedId}`;
}

function cosmeticVideoUrl(versionedId: string): string {
  return `${CLOUDINARY_VIDEO}/q_auto/${versionedId}`;
}

/** Five-tier track: title, icon, still plate, chip, animated plate. */
function gameCosmeticTrack(
  gameId: string,
  gameName: string,
  thaiTitle: string,
  assets: { icon: string; plate1: string; chip: string; plate2: string },
): readonly GameRewardAchievementDef[] {
  return [
    {
      id: `${gameId}-wins-1`,
      title: thaiTitle,
      description: gameWinOrPlayDescription(gameName, 1),
      reward: { type: 'title', id: `${gameId}-title` },
      rule: gameWinOrPlayRule(gameId, 1),
      cosmetic: { label: thaiTitle, gameId },
    },
    {
      id: `${gameId}-wins-2`,
      title: `ไอคอน ${gameName}`,
      description: gameWinOrPlayDescription(gameName, 2),
      reward: { type: 'icon', id: `${gameId}-icon` },
      rule: gameWinOrPlayRule(gameId, 2),
      cosmetic: {
        label: `ไอคอน ${gameName}`,
        gameId,
        imageUrl: cosmeticImageUrl(assets.icon),
      },
    },
    {
      id: `${gameId}-wins-3`,
      title: `ป้ายชื่อ ${gameName}`,
      description: gameWinOrPlayDescription(gameName, 3),
      reward: { type: 'nameplate', id: `${gameId}-plate-1` },
      rule: gameWinOrPlayRule(gameId, 3),
      cosmetic: {
        label: `ป้ายชื่อ ${gameName}`,
        gameId,
        theme: gameId,
        motion: 'static',
        imageUrl: cosmeticImageUrl(assets.plate1),
      },
    },
    {
      id: `${gameId}-wins-4`,
      title: `ชิป ${gameName}`,
      description: gameWinOrPlayDescription(gameName, 4),
      reward: { type: 'chip', id: `${gameId}-chip` },
      rule: gameWinOrPlayRule(gameId, 4),
      cosmetic: {
        label: `ชิป ${gameName}`,
        gameId,
        theme: gameId,
        imageUrl: cosmeticImageUrl(assets.chip),
      },
    },
    {
      id: `${gameId}-wins-5`,
      title: `ป้ายชื่อ ${gameName} 2`,
      description: gameWinOrPlayDescription(gameName, 5),
      reward: { type: 'nameplate', id: `${gameId}-plate-2` },
      rule: gameWinOrPlayRule(gameId, 5),
      cosmetic: {
        label: `ป้ายชื่อ ${gameName} 2`,
        gameId,
        theme: gameId,
        motion: 'animated',
        videoUrl: cosmeticVideoUrl(assets.plate2),
      },
    },
  ];
}

/**
 * Tracks whose art landed in `board-game-cafe-achievements/<game>`.
 * `gameId` matches the engine id, which can differ from the Cloudinary filename.
 */
export const UPLOADED_GAME_REWARD_TRACKS: readonly GameRewardAchievementDef[] = [
  ...gameCosmeticTrack('avalon', 'Avalon', 'ฉันฝ่ายดีนะ!', {
    icon: 'v1793435990/avalon-icon',
    plate1: 'v1793435991/avalon-plate-1',
    chip: 'v1793435991/avalon-chip',
    plate2: 'v1793435992/avalon-plate-2.mp4',
  }),
  ...gameCosmeticTrack('connect-4', 'Connect 4', 'ยิ้มแล้วหย่อนเลย!', {
    icon: 'v1793435993/connect4-icon',
    plate1: 'v1793435993/connect4-plate-1',
    chip: 'v1793435993/connect4-chip',
    plate2: 'v1793435994/connect4-plate-2.mp4',
  }),
  ...gameCosmeticTrack('survive-the-island', 'Survive the Island', 'เกาะนี้มีระเบิด!', {
    icon: 'v1793435995/survive-the-island-icon',
    plate1: 'v1793435995/survive-the-island-plate-1',
    chip: 'v1793435996/survive-the-island-chip',
    plate2: 'v1793435997/survive-the-island-plate-2.mp4',
  }),
  ...gameCosmeticTrack('wavelength', 'Wavelength', 'คิดตรงกันป่ะ?', {
    icon: 'v1793435997/wavelength-icon',
    plate1: 'v1793435998/wavelength-plate-1',
    chip: 'v1793435998/wavelength-chip',
    plate2: 'v1793435999/wavelength-plate-2.mp4',
  }),
  ...gameCosmeticTrack('fugitive', 'Fugitive', 'ยิ้มแล้ววิ่งเลย!', {
    icon: 'v1793436273/fugitive-icon',
    plate1: 'v1793436274/fugitive-plate-1',
    chip: 'v1793436275/fugitive-chip',
    plate2: 'v1793436276/fugitive-plate-2.mp4',
  }),
  ...gameCosmeticTrack('hey-thats-my-fish', "Hey, That's My Fish!", 'ปลาของฉันนะ!', {
    icon: 'v1793437454/hey-thats-my-fish-icon',
    plate1: 'v1793437454/hey-thats-my-fish-plate-1',
    chip: 'v1793437455/hey-thats-my-fish-chip',
    plate2: 'v1793437670/hey-thats-my-fish-plate-2.mp4',
  }),
  ...gameCosmeticTrack('spicy', 'Spicy', 'เผ็ดจนน้ำตาไหล!', {
    icon: 'v1793438479/spicy-icon',
    plate1: 'v1793438480/spicy-plate-1',
    chip: 'v1793438481/spicy-chip',
    plate2: 'v1793438482/spicy-plate-2.mp4',
  }),
  ...gameCosmeticTrack('sky-team', 'Sky Team', 'พร้อมลงจอดนะกัปตัน!', {
    icon: 'v1793439971/sky-team-icon',
    plate1: 'v1793439972/sky-team-plate-1',
    chip: 'v1793439973/sky-team-chip',
    plate2: 'v1793440215/sky-team-plate-2.mp4',
  }),
  ...gameCosmeticTrack('codenames', 'Codenames', 'สายลับรหัสลับ!', {
    icon: 'v1793514484/codenames-icon',
    plate1: 'v1793514487/codenames-plate-1',
    chip: 'v1793514490/codenames-chip',
    plate2: 'v1793514797/codenames-plate-2.mp4',
  }),
  ...gameCosmeticTrack('cup-the-crab', 'The Cup Crab', 'ปูหมวกแก้ว!', {
    icon: 'v1793515008/the-cup-crab-icon',
    plate1: 'v1793515011/the-cup-crab-plate-1',
    chip: 'v1793515013/the-cup-crab-chip',
    plate2: 'v1793515017/the-cup-crab-plate-2.mp4',
  }),
  ...gameCosmeticTrack('flip7', 'Flip 7', 'เสี่ยงอีกใบไหวไหม?', {
    icon: 'v1793515901/flip-7-icon',
    plate1: 'v1793515904/flip-7-plate-1',
    chip: 'v1793515431/flip-7-chip',
    plate2: 'v1793515908/flip-7-plate-2.mp4',
  }),
  ...gameCosmeticTrack('hues-and-cues', 'Hues and Cues', 'สีนี้ในใจใครบ้าง?', {
    icon: 'v1793516054/hues-and-cues-icon',
    plate1: 'v1793516056/hues-and-cues-plate-1',
    chip: 'v1793516059/hues-and-cues-chip',
    plate2: 'v1793516063/hues-and-cues-plate-2.mp4',
  }),
  ...gameCosmeticTrack('insider', 'Insider', 'ใครคือคนใน? ตาเห็นนะ!', {
    icon: 'v1793516195/insider-icon',
    plate1: 'v1793516197/insider-plate-1',
    chip: 'v1793516200/insider-chip',
    plate2: 'v1793516203/insider-plate-2.mp4',
  }),
  ...gameCosmeticTrack('salem-1692', 'Salem 1692', 'แม่มดอยู่ใกล้ตัว!', {
    icon: 'v1793516668/salem-1692-icon',
    plate1: 'v1793516671/salem-1692-plate-1',
    chip: 'v1793516674/salem-1692-chip',
    plate2: 'v1793516963/salem-1692-plate-2.mp4',
  }),
  // Art may land later under board-game-cafe-achievements/7-wonders-duel/
  ...gameCosmeticTrack('7-wonders-duel', '7 Wonders Duel', 'สองนคร สองชะตา!', {
    icon: '7-wonders-duel-icon',
    plate1: '7-wonders-duel-plate-1',
    chip: '7-wonders-duel-chip',
    plate2: '7-wonders-duel-plate-2.mp4',
  }),
  ...gameCosmeticTrack('spots', 'Spots', 'โฮ่ง! แต้มครบแล้ว!', {
    icon: 'v1797492399/spots-icon',
    plate1: 'v1797492402/spots-plate-1',
    chip: 'v1797492404/spots-chip',
    plate2: 'v1797492408/spots-plate-2.mp4',
  }),
  ...gameCosmeticTrack('cant-stop', "Can't Stop", 'หยุดไม่ได้แล้ว!', {
    icon: 'v1797497907/cant-stop-icon',
    plate1: 'v1797497909/cant-stop-plate-1',
    chip: 'v1797497913/cant-stop-chip',
    plate2: 'v1797497920/cant-stop-plate-2.mp4',
  }),
  ...gameCosmeticTrack('quoridor', 'Quoridor', 'ทางตันแล้วจ้า!', {
    icon: 'v1797500885/quoridor-icon',
    plate1: 'v1797500887/quoridor-plate-1',
    chip: 'v1797500889/quoridor-chip',
    plate2: 'v1797500893/quoridor-plate-2.mp4',
  }),
  ...gameCosmeticTrack('lost-cities', 'Lost Cities', 'ขุดเจอเมืองที่หายไป!', {
    // Media Library folder: board-game-cafe-achievements/lost-cities/
    icon: 'v1797517444/lost-cities-icon',
    plate1: 'v1797517447/lost-cities-plate-1',
    chip: 'v1797517451/lost-cities-chip',
    plate2: 'v1797517455/lost-cities-plate-2.mp4',
  }),
  ...gameCosmeticTrack('through-the-desert', 'Through the Desert', 'ข้ามทะเลทรายไป!', {
    // Media Library folder: board-game-cafe-achievements/through-the-desert/
    // Public ids are top-level `through-the-desert-*` (plate-2 is an 8s mp4).
    icon: 'v1797521057/through-the-desert-icon',
    plate1: 'v1797521057/through-the-desert-plate-1',
    chip: 'v1797521058/through-the-desert-chip',
    plate2: 'v1797521063/through-the-desert-plate-2.mp4',
  }),
  ...gameCosmeticTrack('kingdomino', 'Kingdomino', 'ราชาโดมิโนสร้างอาณาจักร', {
    icon: 'v1797578869/kingdomino-icon',
    plate1: 'v1797578870/kingdomino-plate-1',
    chip: 'v1797578870/kingdomino-chip',
    plate2: 'v1797578873/kingdomino-plate-2.mp4',
  }),
  ...gameCosmeticTrack('up-or-down', 'Up or Down?', 'เซียนลิฟต์ขึ้นลง', {
    icon: 'v1797595474/up-or-down-icon',
    plate1: 'v1797595475/up-or-down-plate-1',
    chip: 'v1797595474/up-or-down-chip',
    plate2: 'v1797595476/up-or-down-plate-2.mp4',
  }),
  ...gameCosmeticTrack('saboteur', 'Saboteur', 'จอมขุดทองตัวจริง', {
    icon: 'v1797605809/saboteur-icon',
    plate1: 'v1797605810/saboteur-plate-1',
    chip: 'v1797605810/saboteur-chip',
    plate2: 'v1797605812/saboteur-plate-2.mp4',
  }),
  ...gameCosmeticTrack('13-clues', '13 Clues', 'ยอดนักสืบแห่งลอนดอน', {
    icon: 'v1797734122/13-clues-icon',
    plate1: 'v1797734125/13-clues-plate-1',
    chip: 'v1797734127/13-clues-chip',
    plate2: 'v1797734131/13-clues-plate-2.mp4',
  }),
  ...gameCosmeticTrack('sea-salt-and-paper', 'Sea Salt & Paper', 'เจ้าสมุทรกระดาษพับ!', {
    icon: 'v1797676185/sea-salt-and-paper-icon',
    plate1: 'v1797676185/sea-salt-and-paper-plate-1',
    chip: 'v1797676186/sea-salt-and-paper-chip',
    plate2: 'v1797676187/sea-salt-and-paper-plate-2.mp4',
  }),
  ...gameCosmeticTrack('abracawhat', 'Abracada…What?', 'จอมเวทสายเดา!', {
    icon: 'v1797697424/abracawhat-icon',
    plate1: 'v1797697427/abracawhat-plate-1',
    chip: 'v1797697430/abracawhat-chip',
    plate2: 'v1797697434/abracawhat-plate-2.mp4',
  }),
  ...gameCosmeticTrack('carcassonne', 'Carcassonne', 'เจ้าเมืองป้อมปราการ', {
    icon: 'v1798162370/carcassonne-icon.png',
    plate1: 'v1798162373/carcassonne-plate-1.webp',
    chip: 'v1798162376/carcassonne-chip.webp',
    plate2: 'v1798162380/carcassonne-plate-2.mp4',
  }),
  ...gameCosmeticTrack('6-nimmt', '6 nimmt!', 'เจ้าพ่อหลบหัววัว!', {
    icon: 'v1797733874/6-nimmt-icon',
    plate1: 'v1797733878/6-nimmt-plate-1',
    chip: 'v1797733881/6-nimmt-chip',
    plate2: 'v1797733886/6-nimmt-plate-2.mp4',
  }),
  ...gameCosmeticTrack('goodcritters', 'GoodCritters', 'เจ้าพ่อแก๊งโจร', {
    icon: 'v1798210244/goodcritters-icon.png',
    plate1: 'v1798210246/goodcritters-plate-1.webp',
    chip: 'v1798210249/goodcritters-chip.webp',
    plate2: 'v1798210252/goodcritters-plate-2.mp4',
  }),
  ...gameCosmeticTrack('castle-combo', 'Castle Combo', 'เจ้าปราสาทคอมโบ', {
    icon: 'v1798212310/castle-combo-icon.png',
    plate1: 'v1798212312/castle-combo-plate-1.webp',
    chip: 'v1798212315/castle-combo-chip.webp',
    plate2: 'v1798212319/castle-combo-plate-2.mp4',
  }),
  ...gameCosmeticTrack('digging-for-dinos', 'Digging for Dinos', 'นักขุดฟอสซิลตำนาน', {
    icon: 'v1798249387/digging-for-dinos-icon.png',
    plate1: 'v1798249389/digging-for-dinos-plate-1.webp',
    chip: 'v1798249392/digging-for-dinos-chip.webp',
    plate2: 'v1798249397/digging-for-dinos-plate-2.mp4',
  }),
  ...gameCosmeticTrack('solstis', 'Solstis', 'ผู้พิทักษ์ขุนเขา', {
    icon: 'v1798421243/solstis-icon.png',
    plate1: 'v1798421242/solstis-plate-1.webp',
    chip: 'v1798421243/solstis-chip.webp',
    plate2: 'v1798421246/solstis-plate-2.mp4',
  }),
  ...gameCosmeticTrack('splendor-duel', 'Splendor Duel', 'ผู้พิชิตมงกุฎ', {
    icon: 'v1798420906/splendor-duel-icon.png',
    plate1: 'v1798420906/splendor-duel-plate-1.webp',
    chip: 'v1798420906/splendor-duel-chip.webp',
    plate2: 'v1798420910/splendor-duel-plate-2.mp4',
  }),
  // Media Library folder: board-game-cafe-achievements/break-the-code/
  // Public ids are top-level `break-the-code-*` (plate-2 is an mp4).
  ...gameCosmeticTrack('break-the-code', 'Break the Code', 'ยอดนักถอดรหัส', {
    icon: 'v1798423525/break-the-code-icon.png',
    plate1: 'v1798423528/break-the-code-plate-1.webp',
    chip: 'v1798423532/break-the-code-chip.webp',
    plate2: 'v1798423536/break-the-code-plate-2.mp4',
  }),
  ...gameCosmeticTrack('secret-hitler', 'Secret Hitler', 'เปิดโปงผู้นำเงา', {
    icon: 'v1798800964/secret-hitler-icon.png',
    plate1: 'v1798800967/secret-hitler-plate-1',
    chip: 'v1798800962/secret-hitler-chip',
    plate2: 'v1798800969/secret-hitler-plate-2.mp4',
  }),
  ...gameCosmeticTrack('dixit', 'Dixit', 'นักเล่าเรื่องแห่งเรือเหาะ', {
    icon: 'v1798788467/dixit-icon.png',
    plate1: 'v1798788466/dixit-plate-1.webp',
    chip: 'v1798788466/dixit-chip.webp',
    plate2: 'v1798788467/dixit-plate-2.mp4',
  }),
  ...gameCosmeticTrack('coup', 'Coup', 'จอมลวงโลกแห่งราชสำนัก', {
    icon: 'v1798798020/coup-icon.png',
    plate1: 'v1798798020/coup-plate-1.webp',
    chip: 'v1798798020/coup-chip.webp',
    plate2: 'v1798798021/coup-plate-2.mp4',
  }),
  ...gameCosmeticTrack('nmbr-9', 'NMBR 9', 'หอคอยตัวเลข', {
    icon: 'v1798800350/nmbr-9-icon.png',
    plate1: 'v1798800350/nmbr-9-plate-1.webp',
    chip: 'v1798800350/nmbr-9-chip.webp',
    plate2: 'v1798800352/nmbr-9-plate-2.mp4',
  }),
  ...gameCosmeticTrack('crypt', 'Crypt', 'โจรสุสานราชา', {
    icon: 'v1798799867/crypt-icon.png',
    plate1: 'v1798799867/crypt-plate-1.webp',
    chip: 'v1798799862/crypt-chip.webp',
    plate2: 'v1798799870/crypt-plate-2.mp4',
  }),
];

export const GAME_REWARD_TRACKS: readonly GameRewardAchievementDef[] = [
  ...MARRAKECH_REWARD_TRACK,
  ...EXPLODING_KITTENS_REWARD_TRACK,
  ...CAMEL_UP_REWARD_TRACK,
  ...TICKET_TO_RIDE_REWARD_TRACK,
  ...CS_FILES_REWARD_TRACK,
  ...UNDERCOVER_REWARD_TRACK,
  ...SIMILO_REWARD_TRACK,
  ...SPLENDOR_REWARD_TRACK,
  ...UPLOADED_GAME_REWARD_TRACKS,
] as const;

/** Game ids that have a cosmetic reward track, in catalog order. */
export const REWARD_TRACK_GAME_IDS: readonly string[] = [
  ...new Set(GAME_REWARD_TRACKS.map((a) => a.cosmetic.gameId)),
];

/** The reward track for one game, ordered by threshold. */
export function getGameRewardTrack(gameId: string): GameRewardAchievementDef[] {
  return GAME_REWARD_TRACKS.filter((a) => a.cosmetic.gameId === gameId);
}

export const ACHIEVEMENTS: readonly AchievementDef[] = [
  {
    id: 'wins-1',
    title: 'ชัยชนะแรก',
    description: 'ชนะแมตช์อย่างน้อย 1 ครั้ง (ทุกเกม)',
    reward: { type: 'nameplate', id: 'bronze' },
    rule: { kind: 'wins', count: 1 },
  },
  {
    id: 'chip-wins-1',
    title: 'ชิปทองแดง',
    description: 'ชนะแมตช์อย่างน้อย 1 ครั้ง — ปลดล็อกชิปชื่อทองแดง',
    reward: { type: 'chip', id: 'chip-bronze' },
    rule: { kind: 'wins', count: 1 },
  },
  {
    id: 'wins-5',
    title: 'ห้าชัย',
    description: 'ชนะแมตช์อย่างน้อย 5 ครั้ง (ทุกเกม)',
    reward: { type: 'nameplate', id: 'silver' },
    rule: { kind: 'wins', count: 5 },
  },
  {
    id: 'chip-wins-5',
    title: 'ชิปเงิน',
    description: 'ชนะแมตช์อย่างน้อย 5 ครั้ง — ปลดล็อกชิปชื่อเงิน',
    reward: { type: 'chip', id: 'chip-silver' },
    rule: { kind: 'wins', count: 5 },
  },
  {
    id: 'wins-10',
    title: 'สิบชัย',
    description: 'ชนะแมตช์อย่างน้อย 10 ครั้ง (ทุกเกม)',
    reward: { type: 'nameplate', id: 'gold' },
    rule: { kind: 'wins', count: 10 },
  },
  {
    id: 'chip-wins-10',
    title: 'ชิปทอง',
    description: 'ชนะแมตช์อย่างน้อย 10 ครั้ง — ปลดล็อกชิปชื่อทอง',
    reward: { type: 'chip', id: 'chip-gold' },
    rule: { kind: 'wins', count: 10 },
  },
  ...GAME_REWARD_TRACKS,
] as const;

const ACHIEVEMENT_BY_ID = new Map(ACHIEVEMENTS.map((a) => [a.id, a]));
const REWARD_IDS_BY_TYPE = {
  nameplate: new Set(
    ACHIEVEMENTS.filter((a) => a.reward.type === 'nameplate').map((a) => a.reward.id),
  ),
  title: new Set(ACHIEVEMENTS.filter((a) => a.reward.type === 'title').map((a) => a.reward.id)),
  icon: new Set(ACHIEVEMENTS.filter((a) => a.reward.type === 'icon').map((a) => a.reward.id)),
  chip: new Set(ACHIEVEMENTS.filter((a) => a.reward.type === 'chip').map((a) => a.reward.id)),
};

export function getAchievementDef(id: string): AchievementDef | undefined {
  return ACHIEVEMENT_BY_ID.get(id);
}

export function isAchievementSatisfied(rule: AchievementRule, stats: AchievementStats): boolean {
  if (rule.kind === 'any') {
    return rule.rules.some((leaf) => isAchievementSatisfied(leaf, stats));
  }
  if (rule.kind === 'wins') {
    const n = rule.gameId ? (stats.winsByGame?.[rule.gameId] ?? 0) : stats.wins;
    return n >= rule.count;
  }
  const n = rule.gameId ? (stats.matchesByGame?.[rule.gameId] ?? 0) : stats.matchesPlayed;
  return n >= rule.count;
}

/** Achievement ids unlocked in DB, plus any whose rules are already met by stats. */
export function effectiveUnlockedAchievementIds(
  unlockedAchievementIds: ReadonlySet<string>,
  stats: AchievementStats,
): Set<string> {
  const next = new Set(unlockedAchievementIds);
  for (const a of ACHIEVEMENTS) {
    if (isAchievementSatisfied(a.rule, stats)) next.add(a.id);
  }
  return next;
}

/** Achievement ids whose rules are met and not yet unlocked. */
export function achievementsToGrant(
  stats: AchievementStats,
  alreadyUnlocked: ReadonlySet<string>,
): AchievementDef[] {
  return ACHIEVEMENTS.filter(
    (a) => !alreadyUnlocked.has(a.id) && isAchievementSatisfied(a.rule, stats),
  );
}

/** Nameplate ids the player may equip given unlock rows. */
export function unlockedNameplateIds(unlockedAchievementIds: ReadonlySet<string>): Set<string> {
  const ids = new Set<string>([DEFAULT_NAMEPLATE_ID]);
  for (const achievementId of unlockedAchievementIds) {
    const def = getAchievementDef(achievementId);
    if (def?.reward.type === 'nameplate') {
      ids.add(def.reward.id);
    }
  }
  return ids;
}

export function canEquipNameplate(
  nameplateId: string,
  unlockedAchievementIds: ReadonlySet<string>,
): boolean {
  if (nameplateId === DEFAULT_NAMEPLATE_ID) return true;
  if (!REWARD_IDS_BY_TYPE.nameplate.has(nameplateId)) return false;
  return unlockedNameplateIds(unlockedAchievementIds).has(nameplateId);
}

/** Title ids the player may equip given unlock rows. */
export function unlockedTitleIds(unlockedAchievementIds: ReadonlySet<string>): Set<string> {
  const ids = new Set<string>([NO_COSMETIC_ID]);
  for (const achievementId of unlockedAchievementIds) {
    const def = getAchievementDef(achievementId);
    if (def?.reward.type === 'title') {
      ids.add(def.reward.id);
    }
  }
  return ids;
}

export function canEquipTitle(
  titleId: string,
  unlockedAchievementIds: ReadonlySet<string>,
): boolean {
  if (titleId === NO_COSMETIC_ID) return true;
  if (!REWARD_IDS_BY_TYPE.title.has(titleId)) return false;
  return unlockedTitleIds(unlockedAchievementIds).has(titleId);
}

/** Icon ids the player may equip given unlock rows. */
export function unlockedIconIds(unlockedAchievementIds: ReadonlySet<string>): Set<string> {
  const ids = new Set<string>([NO_COSMETIC_ID]);
  for (const achievementId of unlockedAchievementIds) {
    const def = getAchievementDef(achievementId);
    if (def?.reward.type === 'icon') {
      ids.add(def.reward.id);
    }
  }
  return ids;
}

export function canEquipIcon(iconId: string, unlockedAchievementIds: ReadonlySet<string>): boolean {
  if (iconId === NO_COSMETIC_ID) return true;
  if (!REWARD_IDS_BY_TYPE.icon.has(iconId)) return false;
  return unlockedIconIds(unlockedAchievementIds).has(iconId);
}

/** Chip ids the player may equip given unlock rows. */
export function unlockedChipIds(unlockedAchievementIds: ReadonlySet<string>): Set<string> {
  const ids = new Set<string>([NO_COSMETIC_ID]);
  for (const achievementId of unlockedAchievementIds) {
    const def = getAchievementDef(achievementId);
    if (def?.reward.type === 'chip') {
      ids.add(def.reward.id);
    }
  }
  return ids;
}

export function canEquipChip(chipId: string, unlockedAchievementIds: ReadonlySet<string>): boolean {
  if (chipId === NO_COSMETIC_ID) return true;
  if (!REWARD_IDS_BY_TYPE.chip.has(chipId)) return false;
  return unlockedChipIds(unlockedAchievementIds).has(chipId);
}

/** Resolve which achievement grants a nameplate (for UI copy). */
export function achievementForNameplateReward(nameplateId: string): AchievementDef | undefined {
  return ACHIEVEMENTS.find((a) => a.reward.type === 'nameplate' && a.reward.id === nameplateId);
}

export function achievementForTitleReward(titleId: string): AchievementDef | undefined {
  return ACHIEVEMENTS.find((a) => a.reward.type === 'title' && a.reward.id === titleId);
}

export function achievementForIconReward(iconId: string): AchievementDef | undefined {
  return ACHIEVEMENTS.find((a) => a.reward.type === 'icon' && a.reward.id === iconId);
}

export function achievementForChipReward(chipId: string): AchievementDef | undefined {
  return ACHIEVEMENTS.find((a) => a.reward.type === 'chip' && a.reward.id === chipId);
}
