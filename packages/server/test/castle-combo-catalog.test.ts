import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  CASTLE_COMBO_CARD_DEFS,
  CASTLE_COMBO_CARD_VERSIONS,
  CASTLE_COMBO_CASTLE_DEFS,
  CASTLE_COMBO_OFFICIAL_SHIELD_COUNTS,
  CASTLE_COMBO_TOKEN_VERSIONS,
  CASTLE_COMBO_VILLAGE_DEFS,
  assertCastleComboCatalogIntegrity,
  castleComboCardUrl,
  castleComboCoverUrl,
  castleComboTokenUrl,
  countCastleComboShields,
} from 'shared';

describe('Castle Combo catalog integrity', () => {
  it('has exactly 78 cards (39 castle + 39 village)', () => {
    assert.equal(CASTLE_COMBO_CARD_DEFS.length, 78);
    assert.equal(CASTLE_COMBO_CASTLE_DEFS.length, 39);
    assert.equal(CASTLE_COMBO_VILLAGE_DEFS.length, 39);
  });

  it('matches the official rulebook 105-shield distribution invariant', () => {
    assert.doesNotThrow(() => assertCastleComboCatalogIntegrity());

    const castle = countCastleComboShields(CASTLE_COMBO_CASTLE_DEFS);
    const village = countCastleComboShields(CASTLE_COMBO_VILLAGE_DEFS);
    const total = countCastleComboShields(CASTLE_COMBO_CARD_DEFS);

    assert.deepEqual(castle, { ...CASTLE_COMBO_OFFICIAL_SHIELD_COUNTS.castle });
    assert.deepEqual(village, { ...CASTLE_COMBO_OFFICIAL_SHIELD_COUNTS.village });
    assert.deepEqual(total, { ...CASTLE_COMBO_OFFICIAL_SHIELD_COUNTS.total });

    assert.equal(
      Object.values(castle).reduce((a, b) => a + b, 0),
      52,
    );
    assert.equal(
      Object.values(village).reduce((a, b) => a + b, 0),
      53,
    );
    assert.equal(
      Object.values(total).reduce((a, b) => a + b, 0),
      105,
    );
  });

  it('has Cloudinary versions for every card, both backs, cover, and tokens', () => {
    for (const def of CASTLE_COMBO_CARD_DEFS) {
      assert.equal(typeof CASTLE_COMBO_CARD_VERSIONS[def.id], 'number', def.id);
      assert.match(castleComboCardUrl(def.id), /^https:\/\/res\.cloudinary\.com\//);
    }
    assert.equal(typeof CASTLE_COMBO_CARD_VERSIONS['castle-back'], 'number');
    assert.equal(typeof CASTLE_COMBO_CARD_VERSIONS['village-back'], 'number');
    assert.match(castleComboCoverUrl(), /\/castle-combo\/cover/);
    for (const token of ['coin-1', 'coin-5', 'key-1', 'key-3', 'messenger'] as const) {
      assert.equal(typeof CASTLE_COMBO_TOKEN_VERSIONS[token], 'number');
      assert.match(castleComboTokenUrl(token), new RegExp(`/tokens/${token}`));
    }
  });

  it('has Thai names and valid messenger icons', () => {
    for (const def of CASTLE_COMBO_CARD_DEFS) {
      assert.ok(def.nameTh.length > 0, def.id);
      assert.ok(def.nameEn.length > 0, def.id);
      assert.ok(
        def.messengerIcon === null ||
          def.messengerIcon === 'castle' ||
          def.messengerIcon === 'village',
        def.id,
      );
      assert.ok(def.printedCost >= 0 && def.printedCost <= 7, def.id);
      assert.ok(def.shields.length >= 1 && def.shields.length <= 2, def.id);
      assert.equal(typeof def.scoringScroll.points, 'number', def.id);
    }
  });
});
