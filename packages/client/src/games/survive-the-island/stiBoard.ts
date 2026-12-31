import type {
  SurviveTheIslandAbility,
  SurviveTheIslandPlacement,
  SurviveTheIslandPlayerView,
  SurviveTheIslandWaterSpace,
} from 'shared';
import { surviveTheIslandTileIdForWaterSpace, surviveTheIslandWaterCellForSpace } from 'shared';
import { stiAdventurerSrc, stiArt, stiCreatureSrc } from './art';
import {
  DEFAULT_SURVIVE_THE_ISLAND_LAYOUT,
  SURVIVE_THE_ISLAND_CELLS,
  surviveTheIslandCellCenter,
} from './boardLayout';

export type StiView = SurviveTheIslandPlayerView;
export type StiAdventurer = StiView['adventurers'][number];
export type StiRaft = StiView['rafts'][number];
export type StiCreature = StiView['creatures'][number];

/** Centre of a piece on the board, in % of the board, and how much it is shrunk. */
export type StiSpot = { left: number; top: number; scale: number };

const LAYOUT = DEFAULT_SURVIVE_THE_ISLAND_LAYOUT;

/** Fly-anchor keys for this game. */
export const stiAnchor = {
  adventurer: (id: string) => `sti-adv:${id}`,
  hand: 'sti-hand',
};

export function stiWaterPoint(waterSpaceId: SurviveTheIslandWaterSpace) {
  const waterCell = surviveTheIslandWaterCellForSpace(waterSpaceId);
  if (!waterCell) return null;
  return {
    left: LAYOUT.gridOrigin.left + (waterCell.q2 / 2) * LAYOUT.columnPitch,
    top: LAYOUT.gridOrigin.top + (waterCell.row - 3) * LAYOUT.rowPitch,
  };
}

export function stiTilePoint(tileId: number) {
  return surviveTheIslandCellCenter(LAYOUT, SURVIVE_THE_ISLAND_CELLS[tileId]!);
}

export function stiPlacementPoint(placement: SurviveTheIslandPlacement) {
  if (placement.tileId != null) return stiTilePoint(placement.tileId);
  if (placement.waterSpaceId != null) return stiWaterPoint(placement.waterSpaceId);
  return null;
}

function adventurerStackOffset(index: number, total: number): StiSpot {
  const layouts = [
    [{ left: 0, top: 0 }],
    [
      { left: -1.25, top: 0 },
      { left: 1.25, top: 0 },
    ],
    [
      { left: -1.3, top: -1 },
      { left: 1.3, top: -1 },
      { left: 0, top: 1.25 },
    ],
    [
      { left: -1.35, top: -1 },
      { left: 1.35, top: -1 },
      { left: -1.35, top: 1 },
      { left: 1.35, top: 1 },
    ],
  ];
  if (total <= layouts.length) {
    return { ...layouts[total - 1]![index]!, scale: total === 1 ? 1 : total === 2 ? 0.82 : 0.72 };
  }
  const angle = (Math.PI * 2 * index) / total - Math.PI / 2;
  const radius = total <= 6 ? 1.65 : 2.2;
  return { left: Math.cos(angle) * radius, top: Math.sin(angle) * radius, scale: 0.65 };
}

/** A row beside a raft: passengers above it, swimmers in the same space below it. */
function raftRowOffset(index: number, total: number, top: number): StiSpot {
  return {
    left: (index - (total - 1) / 2) * 2.2,
    top,
    scale: total === 1 ? 0.72 : total === 2 ? 0.66 : 0.6,
  };
}

/** Fan creatures sharing a space so each stays visible and clickable. */
function creatureStackOffset(index: number, total: number): StiSpot {
  if (total <= 1) return { left: 0, top: 0, scale: 1 };
  const layouts = [
    [
      { left: -2.15, top: -0.35 },
      { left: 2.15, top: 0.35 },
    ],
    [
      { left: -2.25, top: -0.9 },
      { left: 2.25, top: -0.9 },
      { left: 0, top: 1.15 },
    ],
  ];
  if (total - 2 < layouts.length) {
    return { ...layouts[total - 2]![index]!, scale: total === 2 ? 0.68 : 0.62 };
  }
  const angle = (Math.PI * 2 * index) / total - Math.PI / 2;
  return { left: Math.cos(angle) * 2.4, top: Math.sin(angle) * 2.4, scale: 0.58 };
}

export type StiSpots = {
  adventurers: Map<string, StiSpot>;
  creatures: Map<string, StiSpot>;
  rafts: Map<string, StiSpot>;
};

type BoardPieces = Pick<StiView, 'adventurers' | 'rafts' | 'creatures'>;

/** Where every piece on the board is drawn. */
export function stiSpots(view: BoardPieces): StiSpots {
  const live = view.adventurers.filter((item) => !item.eliminated && !item.rescued);
  const raftIdByWater = new Map(
    view.rafts.flatMap((raft) =>
      raft.waterSpaceId == null ? [] : [[raft.waterSpaceId, raft.id] as const],
    ),
  );

  const groups = new Map<string, StiAdventurer[]>();
  for (const adventurer of live) {
    const key =
      adventurer.aboardRaftId != null
        ? `raft:${adventurer.aboardRaftId}`
        : adventurer.waterSpaceId != null && raftIdByWater.has(adventurer.waterSpaceId)
          ? `swim-raft:${adventurer.waterSpaceId}`
          : adventurer.tileId != null
            ? `tile:${adventurer.tileId}`
            : adventurer.waterSpaceId
              ? `water:${adventurer.waterSpaceId}`
              : null;
    if (!key) continue;
    const stack = groups.get(key) ?? [];
    stack.push(adventurer);
    groups.set(key, stack);
  }
  const adventurers = new Map<string, StiSpot>();
  for (const [key, stack] of groups) {
    stack.forEach((adventurer, index) => {
      const point =
        adventurer.tileId != null
          ? stiTilePoint(adventurer.tileId)
          : adventurer.waterSpaceId
            ? stiWaterPoint(adventurer.waterSpaceId)
            : null;
      if (!point) return;
      const offset = key.startsWith('raft:')
        ? raftRowOffset(index, stack.length, -2.8)
        : key.startsWith('swim-raft:')
          ? raftRowOffset(index, stack.length, 3)
          : adventurerStackOffset(index, stack.length);
      adventurers.set(adventurer.id, {
        left: point.left + offset.left,
        top: point.top + offset.top,
        scale: offset.scale,
      });
    });
  }

  const creatureGroups = new Map<string, StiCreature[]>();
  for (const creature of view.creatures) {
    const stack = creatureGroups.get(creature.waterSpaceId) ?? [];
    stack.push(creature);
    creatureGroups.set(creature.waterSpaceId, stack);
  }
  const creatures = new Map<string, StiSpot>();
  for (const stack of creatureGroups.values()) {
    stack.forEach((creature, index) => {
      const point = stiWaterPoint(creature.waterSpaceId);
      if (!point) return;
      const offset = creatureStackOffset(index, stack.length);
      creatures.set(creature.id, {
        left: point.left + offset.left,
        top: point.top + offset.top,
        scale: offset.scale,
      });
    });
  }

  const rafts = new Map<string, StiSpot>();
  for (const raft of view.rafts) {
    if (raft.waterSpaceId == null) continue;
    const point = stiWaterPoint(raft.waterSpaceId);
    if (!point) continue;
    const hasPassengers = live.some((item) => item.aboardRaftId === raft.id);
    const hasSwimmers = live.some(
      (item) => item.waterSpaceId === raft.waterSpaceId && item.aboardRaftId == null,
    );
    const nudge = hasPassengers && hasSwimmers ? 0 : hasSwimmers ? -1 : hasPassengers ? 1 : 0;
    rafts.set(raft.id, { left: point.left, top: point.top + nudge, scale: 1 });
  }

  return { adventurers, creatures, rafts };
}

/** A piece that just left the board, drawn where it was for a moment. */
export type StiGhost = {
  key: string;
  kind: 'adventurer' | 'raft' | 'creature';
  src: string;
  spot: StiSpot;
  /** `whirl`: spun down a whirlpool. `sink`: lost to a creature, the volcano or a repellent. */
  style: 'whirl' | 'sink';
  /** A tile is turning over at the same moment: wait until what it hid is showing. */
  late: boolean;
};

let ghostSeq = 0;

/** Pieces that were on the board before this update and are gone after it. */
export function stiGhosts(prev: StiView, next: StiView): StiGhost[] {
  if (next.phase === 'setup_adventurers' || next.phase === 'setup_rafts') return [];
  const revealIsWhirlpool =
    next.lastReveal != null &&
    next.lastReveal.id !== prev.lastReveal?.id &&
    next.lastReveal.back.kind === 'effect' &&
    next.lastReveal.back.effect === 'whirlpool';
  const noticeIsWhirlpool =
    next.eliminationNoticeSeq !== prev.eliminationNoticeSeq &&
    next.eliminationNotice?.cause === 'whirlpool';
  const style = revealIsWhirlpool || noticeIsWhirlpool ? 'whirl' : 'sink';
  const late = next.lastReveal != null && next.lastReveal.id !== prev.lastReveal?.id;
  const before = stiSpots(prev);
  const ghosts: StiGhost[] = [];
  const add = (kind: StiGhost['kind'], id: string, src: string, spot: StiSpot | undefined) => {
    if (!spot) return;
    ghostSeq += 1;
    ghosts.push({ key: `${kind}-${id}-${ghostSeq}`, kind, src, spot, style, late });
  };

  for (const adventurer of prev.adventurers) {
    const now = next.adventurers.find((item) => item.id === adventurer.id);
    if (now?.eliminated && !adventurer.eliminated) {
      add(
        'adventurer',
        adventurer.id,
        stiAdventurerSrc(adventurer.color),
        before.adventurers.get(adventurer.id),
      );
    }
  }
  for (const creature of prev.creatures) {
    if (next.creatures.some((item) => item.id === creature.id)) continue;
    add('creature', creature.id, stiCreatureSrc(creature.kind), before.creatures.get(creature.id));
  }
  for (const raft of prev.rafts) {
    const now = next.rafts.find((item) => item.id === raft.id);
    if (now?.waterSpaceId != null) continue;
    add('raft', raft.id, stiArt.tokens.raft, before.rafts.get(raft.id));
  }
  return ghosts;
}

/* ── Who may press what. These mirror the engine's own checks. ─────────── */

export function creatureDieMoveKind(view: StiView) {
  if (view.phase === 'creatures') return view.creatureToMove;
  return view.pendingCreatureDie?.kind ?? null;
}

export function hasStiDecisionInterrupt(view: StiView): boolean {
  return view.pendingRepellent != null || view.pendingRaftBoarding != null;
}

export function isSelectingCreatureMove(view: StiView): boolean {
  return Boolean(view.canAct && creatureDieMoveKind(view) && !hasStiDecisionInterrupt(view));
}

export function isActionPhaseAct(view: StiView): boolean {
  return (
    view.phase === 'action' &&
    view.canAct &&
    view.pendingCreatureDie == null &&
    !hasStiDecisionInterrupt(view)
  );
}

/**
 * Mirrors engine `playerControlsRaft`: an empty raft is free for anyone; otherwise
 * you need at least as many adventurers aboard as every other player.
 */
export function playerControlsRaft(raft: StiRaft, view: StiView, myId: string): boolean {
  if (raft.waterSpaceId == null) return false;
  const aboard = view.adventurers.filter(
    (adventurer) =>
      !adventurer.eliminated && !adventurer.rescued && adventurer.aboardRaftId === raft.id,
  );
  const own = aboard.filter((adventurer) => adventurer.playerId === myId).length;
  return view.players
    .filter((player) => player.id !== myId)
    .every(
      (opponent) =>
        own >= aboard.filter((adventurer) => adventurer.playerId === opponent.id).length,
    );
}

export function isCreatureMoveTarget(
  creature: StiCreature,
  view: StiView,
  movableCreatureIds: ReadonlySet<string>,
): boolean {
  return (
    isSelectingCreatureMove(view) &&
    creatureDieMoveKind(view) === creature.kind &&
    movableCreatureIds.has(creature.id)
  );
}

export function creatureIsActionable(
  creature: StiCreature,
  view: StiView,
  selectedAbility: SurviveTheIslandAbility | null,
  movableCreatureIds: ReadonlySet<string>,
): boolean {
  return (
    isCreatureMoveTarget(creature, view, movableCreatureIds) ||
    (isActionPhaseAct(view) && (selectedAbility === 'repellent' || selectedAbility === 'dive'))
  );
}

export function adventurerIsActionable(
  adventurer: StiAdventurer,
  view: StiView,
  myId: string,
  selectedAbility: SurviveTheIslandAbility | null,
): boolean {
  if (adventurer.playerId !== myId) return false;
  if (!isActionPhaseAct(view)) return false;
  if (selectedAbility === 'dolphin')
    return adventurer.waterSpaceId != null && adventurer.aboardRaftId == null;
  return selectedAbility == null;
}

export function raftIsActionable(
  raft: StiRaft,
  view: StiView,
  myId: string,
  selectedAbility: SurviveTheIslandAbility | null,
): boolean {
  if (!isActionPhaseAct(view)) return false;
  if (!playerControlsRaft(raft, view, myId)) return false;
  return selectedAbility === 'paddle' || selectedAbility == null;
}

/** Same space rule as the server's check for a pending repellent. */
export function isThreatenedByPendingRepellent(
  adventurer: StiAdventurer,
  pending: NonNullable<StiView['pendingRepellent']>,
): boolean {
  if (adventurer.eliminated || adventurer.rescued) return false;
  if (adventurer.waterSpaceId === pending.waterSpaceId) return true;
  const tileId = surviveTheIslandTileIdForWaterSpace(pending.waterSpaceId);
  return tileId != null && adventurer.tileId === tileId;
}
