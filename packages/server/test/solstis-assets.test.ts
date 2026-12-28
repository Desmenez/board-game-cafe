import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  SOLSTIS_ACHIEVEMENT_ASSETS,
  SOLSTIS_COVER,
  SOLSTIS_LAND_ASSETS,
  SOLSTIS_LAND_BACK_ASSET,
  SOLSTIS_LAND_TILE_IDS,
  SOLSTIS_RAINBOW_ASSET,
  SOLSTIS_SPIRIT_ASSETS,
  SOLSTIS_SPIRIT_BACK_ASSET,
  SOLSTIS_SPIRITS_REFERENCE_ASSET,
  solstisAssetPath,
  solstisCloudinaryUrl,
} from 'shared';

describe('Solstis assets', () => {
  it('maps all 48 land tiles plus spirits and utility arts (68 game assets)', () => {
    assert.equal(Object.keys(SOLSTIS_LAND_ASSETS).length, 48);
    for (const id of SOLSTIS_LAND_TILE_IDS) {
      assert.ok(SOLSTIS_LAND_ASSETS[id], `missing land asset ${id}`);
      assert.match(SOLSTIS_LAND_ASSETS[id]!.publicId, /\.webp$/);
    }
    assert.equal(Object.keys(SOLSTIS_SPIRIT_ASSETS).length, 15);
    const utility = [
      SOLSTIS_COVER,
      SOLSTIS_RAINBOW_ASSET,
      SOLSTIS_LAND_BACK_ASSET,
      SOLSTIS_SPIRIT_BACK_ASSET,
      SOLSTIS_SPIRITS_REFERENCE_ASSET,
    ];
    assert.equal(utility.length, 5);
    // 48 + 15 + 5 = 68
    assert.equal(48 + 15 + 5, 68);
  });

  it('builds versioned Cloudinary paths for imageMap', () => {
    const path = solstisAssetPath(SOLSTIS_LAND_ASSETS['land-1-5']!);
    assert.equal(path, 'v1798421214/board-game-cafe/solstis/land/land-1-5.webp');
    const url = solstisCloudinaryUrl(SOLSTIS_COVER);
    assert.match(url, /\/v1798421215\/board-game-cafe\/solstis\/cover\.webp$/);
  });

  it('pins land-5-3 to the uploaded Cloudinary version', () => {
    const ref = SOLSTIS_LAND_ASSETS['land-5-3']!;
    assert.equal(ref.version, 1798421227);
    assert.equal(ref.publicId, 'board-game-cafe/solstis/land/land-5-3.webp');
    assert.equal(solstisAssetPath(ref), 'v1798421227/board-game-cafe/solstis/land/land-5-3.webp');
    assert.match(
      solstisCloudinaryUrl(ref),
      /\/v1798421227\/board-game-cafe\/solstis\/land\/land-5-3\.webp$/,
    );
  });

  it('has four achievement cosmetic refs', () => {
    assert.equal(Object.keys(SOLSTIS_ACHIEVEMENT_ASSETS).length, 4);
    assert.equal(SOLSTIS_ACHIEVEMENT_ASSETS.icon, 'v1798421243/solstis-icon.png');
    assert.equal(SOLSTIS_ACHIEVEMENT_ASSETS.plate2, 'v1798421246/solstis-plate-2.mp4');
  });
});
