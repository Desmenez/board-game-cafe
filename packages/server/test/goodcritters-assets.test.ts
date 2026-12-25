import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  GOODCRITTERS_CARD_ASSETS,
  GOODCRITTERS_COVER,
  GOODCRITTERS_COVER_URL,
  GOODCRITTERS_EXPECTED_ASSET_COUNT,
  GOODCRITTERS_STANDEE_ASSETS,
  GOODCRITTERS_TOKEN_ASSETS,
  goodCrittersCloudinaryUrl,
  listGoodCrittersAssetRefs,
} from 'shared';

describe('goodcritters asset integrity', () => {
  it('lists exactly 96 gameplay assets from the uploaded map', () => {
    const refs = listGoodCrittersAssetRefs();
    assert.equal(refs.length, GOODCRITTERS_EXPECTED_ASSET_COUNT);
    assert.equal(GOODCRITTERS_EXPECTED_ASSET_COUNT, 96);
    assert.equal(Object.keys(GOODCRITTERS_CARD_ASSETS).length, 70);
    assert.equal(Object.keys(GOODCRITTERS_TOKEN_ASSETS).length, 18);
    assert.equal(Object.keys(GOODCRITTERS_STANDEE_ASSETS).length, 8);
  });

  it('every asset has versioned board-game-cafe/goodcritters publicId', () => {
    for (const ref of listGoodCrittersAssetRefs()) {
      assert.match(ref.version, /^v\d+$/);
      assert.match(ref.publicId, /^board-game-cafe\/goodcritters\//);
      const url = goodCrittersCloudinaryUrl(ref);
      assert.match(url, /^https:\/\/res\.cloudinary\.com\/dpkqjlk3g\/image\/upload\//);
      assert.ok(url.includes(ref.version));
      assert.ok(url.includes(ref.publicId));
    }
  });

  it('wires official cover URL', () => {
    assert.equal(GOODCRITTERS_COVER.version, 'v1798169523');
    assert.equal(GOODCRITTERS_COVER.publicId, 'board-game-cafe/goodcritters/cover');
    assert.equal(
      GOODCRITTERS_COVER_URL,
      'https://res.cloudinary.com/dpkqjlk3g/image/upload/q_auto/f_auto/v1798169523/board-game-cafe/goodcritters/cover',
    );
  });
});
