import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  CARCASSONNE_ART_KEYS,
  CARCASSONNE_START_ART_KEY,
  CARCASSONNE_TILE_ART,
  CARCASSONNE_TILE_BY_LETTER,
  assertCarcassonneArtEdgeIntegrity,
  rotateCarcassonneEdges,
} from 'shared';

describe('carcassonne art integrity', () => {
  it('has exactly 72 unique images with letter counts matching the base set', () => {
    assert.equal(CARCASSONNE_ART_KEYS.length, 72);
    assertCarcassonneArtEdgeIntegrity();
  });

  it('maps every image edges to type edges rotated by artBaseRotation', () => {
    for (const key of CARCASSONNE_ART_KEYS) {
      const art = CARCASSONNE_TILE_ART[key];
      const def = CARCASSONNE_TILE_BY_LETTER[art.letter];
      const expected = rotateCarcassonneEdges(def.edges, art.artBaseRotation);
      assert.deepEqual(
        [...art.imgEdges],
        [...expected],
        `${key}: imgEdges ${art.imgEdges.join('')} != type ${art.letter} rotated ${art.artBaseRotation} (${expected.join('')})`,
      );
    }
  });

  it('reserves a city-parallel-road start tile (letter D)', () => {
    assert.match(CARCASSONNE_START_ART_KEY, /^city-parallel-road-0[1-4]$/);
    assert.equal(CARCASSONNE_TILE_ART[CARCASSONNE_START_ART_KEY].letter, 'D');
  });

  it('assigns city-curve-a to K and city-curve-b to J (mirror geometry)', () => {
    for (const key of CARCASSONNE_ART_KEYS) {
      if (key.startsWith('city-curve-a-')) {
        assert.equal(CARCASSONNE_TILE_ART[key].letter, 'K');
      }
      if (key.startsWith('city-curve-b-')) {
        assert.equal(CARCASSONNE_TILE_ART[key].letter, 'J');
      }
    }
  });
});
