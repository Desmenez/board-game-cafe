import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  KINGDOMINO_EXPECTED_CROWNS,
  KINGDOMINO_EXPECTED_SQUARES,
  assertKingdominoDominoTotals,
  tallyKingdominoDominoes,
} from 'shared';

const sharedRoot = join(dirname(fileURLToPath(import.meta.url)), '../../shared');
const jsonPath = join(sharedRoot, 'src/games/kingdomino/data/dominoes.json');
const tsMirrorDist = join(sharedRoot, 'dist/games/kingdomino/data/dominoes-data.js');

describe('kingdomino domino data integrity', () => {
  it('keeps dominoes.json and the runtime TS mirror deeply equal', async () => {
    const fromJson = JSON.parse(readFileSync(jsonPath, 'utf8'));
    const mod = await import(pathToFileURL(tsMirrorDist).href);
    assert.deepEqual(mod.default, fromJson);
  });

  it('asserts 96 squares / 39 crowns via shared deck loader', () => {
    assertKingdominoDominoTotals();
    const tally = tallyKingdominoDominoes();
    assert.equal(tally.squares, KINGDOMINO_EXPECTED_SQUARES);
    assert.equal(tally.crowns, KINGDOMINO_EXPECTED_CROWNS);
  });
});
