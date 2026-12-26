import { DFD_SPECIES_DEFS, type DfdSpecies } from './catalog.js';
import type { DfdPlayerScore, DfdSkeleton } from './types.js';

export function dfdSkeletonPoints(skeleton: DfdSkeleton): number {
  if (skeleton.completed) {
    return DFD_SPECIES_DEFS[skeleton.species].completedVp;
  }
  return skeleton.pieces.reduce((sum, p) => sum + p.incompleteValue, 0);
}

export function dfdCompletedCount(museum: readonly DfdSkeleton[]): number {
  return museum.filter((s) => s.completed).length;
}

export function dfdLiveScore(museum: readonly DfdSkeleton[]): number {
  return museum.reduce((sum, s) => sum + dfdSkeletonPoints(s), 0);
}

export function dfdBuildPlayerScore(
  playerId: string,
  name: string,
  museum: readonly DfdSkeleton[],
): DfdPlayerScore {
  const skeletons = museum.map((s) => ({
    id: s.id,
    species: s.species,
    completed: s.completed,
    points: dfdSkeletonPoints(s),
  }));
  const completed = skeletons.filter((s) => s.completed);
  const incomplete = skeletons.filter((s) => !s.completed);
  const completedVpList = completed.map((s) => s.points).sort((a, b) => b - a);
  return {
    playerId,
    name,
    total: skeletons.reduce((sum, s) => sum + s.points, 0),
    completedVpList,
    completedCount: completed.length,
    incompletePoints: incomplete.reduce((sum, s) => sum + s.points, 0),
    completedPoints: completed.reduce((sum, s) => sum + s.points, 0),
    skeletons,
  };
}

/**
 * Lexicographical compare of completed-dino VP lists (descending).
 * Returns negative if a ranks higher than b.
 */
export function dfdCompareCompletedVpLists(a: number[], b: number[]): number {
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i += 1) {
    const av = a[i] ?? 0;
    const bv = b[i] ?? 0;
    if (av !== bv) return bv - av;
  }
  return 0;
}

export function dfdRankWinners(scores: readonly DfdPlayerScore[]): string[] {
  if (scores.length === 0) return [];
  const sorted = [...scores].sort((a, b) => {
    if (a.total !== b.total) return b.total - a.total;
    return dfdCompareCompletedVpLists(a.completedVpList, b.completedVpList);
  });
  const best = sorted[0]!;
  return sorted
    .filter(
      (s) =>
        s.total === best.total &&
        dfdCompareCompletedVpLists(s.completedVpList, best.completedVpList) === 0,
    )
    .map((s) => s.playerId);
}

export function dfdSpeciesCompletedVp(species: DfdSpecies): number {
  return DFD_SPECIES_DEFS[species].completedVp;
}
