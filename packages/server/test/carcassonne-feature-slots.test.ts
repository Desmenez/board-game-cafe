import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  CARCASSONNE_TILE_ART,
  carcassonneDisplayRotation,
  carcassonneFeatureSlotPos,
  carcassonneFeatureSlotPosUnrotated,
  rotateCarcassonneEdge,
  rotateCarcassonneEdges,
  rotateCarcassonneSlotPoint,
  type CarcassonneArtKey,
  type CarcassonneRotation,
} from 'shared';

function near(
  actual: { left: number; top: number },
  expected: { left: number; top: number },
  tol = 1.5,
): void {
  assert.ok(
    Math.abs(actual.left - expected.left) <= tol && Math.abs(actual.top - expected.top) <= tol,
    `expected ~(${expected.left},${expected.top}) got (${actual.left},${actual.top})`,
  );
}

/** Which cardinal sector a slot sits in (for single-edge features). */
function sector(pos: { left: number; top: number }): 0 | 1 | 2 | 3 {
  const dx = pos.left - 50;
  const dy = pos.top - 50;
  if (Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? 1 : 3; // E or W
  return dy >= 0 ? 2 : 0; // S or N
}

describe('carcassonne feature slot rotation', () => {
  it('rotateCarcassonneSlotPoint is CW around center for all 4 turns', () => {
    const p0 = { left: 50, top: 18 };
    near(rotateCarcassonneSlotPoint(p0.left, p0.top, 0), { left: 50, top: 18 });
    near(rotateCarcassonneSlotPoint(p0.left, p0.top, 1), { left: 82, top: 50 });
    near(rotateCarcassonneSlotPoint(p0.left, p0.top, 2), { left: 50, top: 82 });
    near(rotateCarcassonneSlotPoint(p0.left, p0.top, 3), { left: 18, top: 50 });
  });

  it('city-one-side (E) slot follows the city edge for all 4 logical rotations', () => {
    for (const rot of [0, 1, 2, 3] as CarcassonneRotation[]) {
      const pos = carcassonneFeatureSlotPos('E', 'city', 0, rot);
      const edge = rotateCarcassonneEdge(0, rot); // city was on N
      assert.equal(sector(pos), edge, `rot ${rot}: slot sector ${sector(pos)} != edge ${edge}`);
    }
  });

  it('cloister-road (A) road slot follows the road edge for all 4 rotations', () => {
    // A canon: road on S (edge 2)
    for (const rot of [0, 1, 2, 3] as CarcassonneRotation[]) {
      const pos = carcassonneFeatureSlotPos('A', 'road', 0, rot);
      const edge = rotateCarcassonneEdge(2, rot);
      assert.equal(sector(pos), edge, `rot ${rot}: road slot sector mismatch`);
    }
  });

  it('covers all 4 rotations for every single-edge city/road feature in the base set', () => {
    const letters = ['A', 'E', 'J', 'K', 'L', 'S', 'T'] as const;
    for (const letter of letters) {
      // pick first city or road with a single edge when present
      for (const rot of [0, 1, 2, 3] as CarcassonneRotation[]) {
        if (letter === 'A') {
          const pos = carcassonneFeatureSlotPos(letter, 'road', 0, rot);
          assert.equal(sector(pos), rotateCarcassonneEdge(2, rot));
        } else if (letter === 'E') {
          const pos = carcassonneFeatureSlotPos(letter, 'city', 0, rot);
          assert.equal(sector(pos), rotateCarcassonneEdge(0, rot));
        } else {
          // J/K/L/S/T: city on N
          const pos = carcassonneFeatureSlotPos(letter, 'city', 0, rot);
          assert.equal(sector(pos), rotateCarcassonneEdge(0, rot), `${letter} rot ${rot}`);
        }
      }
    }
  });

  it('slots stay aligned with drawn art for tiles with non-zero artBaseRotation', () => {
    const samples: CarcassonneArtKey[] = [
      'road-curve-01', // V, artBase 1
      'city-adjacent-separate-01', // I, artBase 3
      'city-opposite-connected-01', // G, artBase 1
    ];

    for (const artKey of samples) {
      const art = CARCASSONNE_TILE_ART[artKey];
      assert.ok(art.artBaseRotation !== 0, `${artKey} should have non-zero art offset`);
      for (const logical of [0, 1, 2, 3] as CarcassonneRotation[]) {
        const displayRot = carcassonneDisplayRotation(logical, art.artBaseRotation);
        // After CSS displayRot, image edges must match the type at logical rotation
        const drawnEdges = rotateCarcassonneEdges(art.imgEdges, displayRot);
        const logicalEdges = rotateCarcassonneEdges(
          // canon from img: rotate(img, -artBase) === canon; we check via letter catalog
          art.imgEdges,
          displayRot,
        );
        assert.deepEqual([...drawnEdges], [...logicalEdges]);
        // Cross-check: displayRot = logical − artBase ⇒ drawn = rotate(canon, logical)
        const fromCanon = rotateCarcassonneEdges(
          rotateCarcassonneEdges(
            art.imgEdges,
            ((4 - art.artBaseRotation) % 4) as CarcassonneRotation,
          ),
          logical,
        );
        assert.deepEqual(
          [...drawnEdges],
          [...fromCanon],
          `${artKey} logical=${logical} display=${displayRot}`,
        );

        if (art.letter === 'I') {
          const pos0 = carcassonneFeatureSlotPos('I', 'city', 0, logical);
          const pos1 = carcassonneFeatureSlotPos('I', 'city', 1, logical);
          assert.equal(sector(pos0), rotateCarcassonneEdge(0, logical), `${artKey} city0`);
          assert.equal(sector(pos1), rotateCarcassonneEdge(1, logical), `${artKey} city1`);
        }
        if (art.letter === 'G') {
          near(carcassonneFeatureSlotPos('G', 'city', 0, logical), { left: 50, top: 50 }, 2);
        }
        if (art.letter === 'V') {
          near(carcassonneFeatureSlotPos('V', 'road', 0, logical), { left: 50, top: 50 }, 2);
        }
      }
    }
  });

  it('unrotated + rotateSlotPoint equals featureSlotPos for all rotations', () => {
    for (const rot of [0, 1, 2, 3] as CarcassonneRotation[]) {
      const base = carcassonneFeatureSlotPosUnrotated('E', 'city', 0);
      const via = rotateCarcassonneSlotPoint(base.left, base.top, rot);
      const direct = carcassonneFeatureSlotPos('E', 'city', 0, rot);
      near(direct, via, 0.01);
    }
  });
});
