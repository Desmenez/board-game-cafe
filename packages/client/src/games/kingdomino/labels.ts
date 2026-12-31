import type { KingdominoColor, KingdominoTerrain } from 'shared';

export const KINGDOMINO_TERRAIN_LABEL_TH: Record<KingdominoTerrain, string> = {
  wheat: 'ข้าวสาลี',
  grass: 'ทุ่งหญ้า',
  water: 'ทะเลสาบ',
  forest: 'ป่า',
  swamp: 'หนองน้ำ',
  mine: 'เหมือง',
};

export const KINGDOMINO_COLOR_LABEL_TH: Record<KingdominoColor, string> = {
  pink: 'ชมพู',
  yellow: 'เหลือง',
  green: 'เขียว',
  blue: 'น้ำเงิน',
};

export const KINGDOMINO_COLOR_HEX: Record<KingdominoColor, string> = {
  pink: '#e879a9',
  yellow: '#e4b84a',
  green: '#5aad6a',
  blue: '#4a8fd4',
};

/** Flight anchor keys for the market and the kingdoms. */
export const kdAnchor = {
  /** A domino in one of the two lines. */
  slot: (dominoNumber: number) => `kd-slot:${dominoNumber}`,
  /** The king standing on a domino. */
  king: (dominoNumber: number) => `kd-king:${dominoNumber}`,
  /** The face-down draw pile. */
  pile: 'kd-pile',
  /** A player's small kingdom on their seat. */
  mini: (playerId: string) => `kd-mini:${playerId}`,
};
