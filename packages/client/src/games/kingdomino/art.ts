import {
  KINGDOMINO_ASSET_URLS,
  getKingdominoDomino,
  type KingdominoColor,
  type KingdominoTerrain,
} from 'shared';

const stubSvg = (label: string, fill: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120"><rect width="120" height="120" fill="${fill}"/><text x="60" y="64" text-anchor="middle" fill="#fff" font-size="14" font-family="sans-serif">${label}</text></svg>`,
  )}`;

export const KINGDOMINO_STUBS = {
  terrain: stubSvg('terrain', '#6b7280'),
  castle: stubSvg('castle', '#9ca3af'),
  king: stubSvg('king', '#a78bfa'),
  start: stubSvg('start', '#78716c'),
  domino: stubSvg('domino', '#57534e'),
} as const;

export function kingdominoTerrainUrl(terrain: KingdominoTerrain, crowns: number): string {
  const key = `${terrain}-${crowns}`;
  return KINGDOMINO_ASSET_URLS.terrain[key] ?? KINGDOMINO_STUBS.terrain;
}

export function kingdominoCastleUrl(color: KingdominoColor): string {
  return KINGDOMINO_ASSET_URLS.castles[color] ?? KINGDOMINO_STUBS.castle;
}

export function kingdominoKingUrl(color: KingdominoColor): string {
  return KINGDOMINO_ASSET_URLS.kings[color] ?? KINGDOMINO_STUBS.king;
}

export function kingdominoStartUrl(color: KingdominoColor): string {
  return KINGDOMINO_ASSET_URLS.startingTiles[color] ?? KINGDOMINO_STUBS.start;
}

export function kingdominoDominoUrls(number: number) {
  try {
    const d = getKingdominoDomino(number);
    return {
      front: d.frontUrl,
      back: d.backUrl,
      left: d.leftHalfUrl,
      right: d.rightHalfUrl,
    };
  } catch {
    return {
      front: KINGDOMINO_STUBS.domino,
      back: KINGDOMINO_STUBS.domino,
      left: KINGDOMINO_STUBS.domino,
      right: KINGDOMINO_STUBS.domino,
    };
  }
}
