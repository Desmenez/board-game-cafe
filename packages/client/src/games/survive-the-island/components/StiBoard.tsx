import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useRef, type CSSProperties } from 'react';
import type {
  SurviveTheIslandAbility,
  SurviveTheIslandPlacement,
  SurviveTheIslandReveal,
  SurviveTheIslandWaterSpace,
} from 'shared';
import { surviveTheIslandWaterSpaceForTile } from 'shared';
import { flyAnchor } from '../../../components/game-kit';
import { imageMap } from '../../../imageMap';
import { cn } from '../../../utils/cn';
import { STI_CREATURE_LABEL, stiAdventurerSrc, stiArt, stiCreatureSrc } from '../art';
import { DEFAULT_SURVIVE_THE_ISLAND_LAYOUT } from '../boardLayout';
import {
  adventurerIsActionable,
  creatureIsActionable,
  isThreatenedByPendingRepellent,
  raftIsActionable,
  stiAnchor,
  stiPlacementPoint,
  stiTilePoint,
  stiWaterPoint,
  type StiGhost,
  type StiSpots,
  type StiView,
} from '../stiBoard';
import { stiTileRevealCard } from '../tileRevealCopy';

const LAYOUT = DEFAULT_SURVIVE_THE_ISLAND_LAYOUT;
/** One step of a piece across the board. */
const MOVE_S = 1.1;
const PLACED_MS = 1500;

const GHOST_WIDTH: Record<StiGhost['kind'], number> = { adventurer: 4.8, raft: 7.2, creature: 7.4 };

type Props = {
  view: StiView;
  myId: string;
  spots: StiSpots;
  availableWaterSpaces: readonly string[];
  /** Island tiles a click will act on (a move, a placement). */
  targetTileIds: readonly number[];
  targetWaterIds: readonly string[];
  setupRaftWaterIds: readonly string[];
  movableCreatureIds: ReadonlySet<string>;
  selectedAdventurerId: string | null;
  selectedRaftId: string | null;
  selectedCreatureId: string | null;
  selectedAbility: SurviveTheIslandAbility | null;
  /** The raft the selected swimmer can climb onto. */
  boardableRaftId: string | null;
  sinking: SurviveTheIslandReveal | null;
  /** The sinking tile has gone under; `tileRect` is where it was on screen. */
  onSinkingEnd: (reveal: SurviveTheIslandReveal, tileRect: DOMRect | null) => void;
  ghosts: StiGhost[];
  onGhostEnd: (key: string) => void;
  placement: SurviveTheIslandPlacement | null;
  onPlacementEnd: () => void;
  onTileClick: (tileId: number) => void;
  onWaterClick: (waterSpaceId: SurviveTheIslandWaterSpace) => void;
  onRaftClick: (raftId: string) => void;
  onCreatureClick: (creatureId: string) => void;
  onAdventurerClick: (adventurerId: string) => void;
};

function tokenLabel(base: string, selected: boolean, actionable: boolean): string {
  if (selected) return `${base} (เลือกอยู่)`;
  if (actionable) return `${base} (เลือกได้)`;
  return base;
}

/** Who just put what where, shown on the spot for a moment. */
function PlacedMarker({
  placement,
  name,
  onEnd,
}: {
  placement: SurviveTheIslandPlacement;
  name: string;
  onEnd: () => void;
}) {
  const ended = useRef(onEnd);
  useEffect(() => {
    ended.current = onEnd;
  });
  useEffect(() => {
    const timer = window.setTimeout(() => ended.current(), PLACED_MS);
    return () => window.clearTimeout(timer);
  }, [placement.id]);

  const point = stiPlacementPoint(placement);
  if (!point) return null;
  const what =
    placement.kind === 'adventurer'
      ? 'วางผจญภัย'
      : placement.kind === 'raft'
        ? 'วางแพ'
        : STI_CREATURE_LABEL[placement.creatureKind ?? 'shark'];
  return (
    <div
      key={`placed-${placement.id}`}
      className="sti-placed"
      style={{ left: `${point.left}%`, top: `${point.top}%` }}
      role="status"
      aria-label={`${name} ${what}`}
    >
      <span className="sti-placed__name">{name}</span>
      <span className="sti-placed__ring" aria-hidden />
    </div>
  );
}

/** The sea board: island tiles, water spaces and every piece on them. */
export function StiBoard({
  view,
  myId,
  spots,
  availableWaterSpaces,
  targetTileIds,
  targetWaterIds,
  setupRaftWaterIds,
  movableCreatureIds,
  selectedAdventurerId,
  selectedRaftId,
  selectedCreatureId,
  selectedAbility,
  boardableRaftId,
  sinking,
  onSinkingEnd,
  ghosts,
  onGhostEnd,
  placement,
  onPlacementEnd,
  onTileClick,
  onWaterClick,
  onRaftClick,
  onCreatureClick,
  onAdventurerClick,
}: Props) {
  const reduceMotion = useReducedMotion();
  const boardRef = useRef<HTMLDivElement>(null);
  const move = { duration: reduceMotion ? 0 : MOVE_S, ease: [0.45, 0, 0.2, 1] as const };
  const hexSize = { width: `${LAYOUT.tileWidth}%`, height: `${LAYOUT.tileHeight}%` };
  const pickingDestination = targetTileIds.length > 0 || targetWaterIds.length > 0;
  const tokensInert = view.phase === 'rising_waters';
  const sinkingTile = sinking
    ? (view.tiles.find((tile) => tile.id === sinking.tileId) ?? null)
    : null;
  const sinkingWater = sinking ? surviveTheIslandWaterSpaceForTile(sinking.tileId) : null;
  const sinkingPoint = sinking ? stiTilePoint(sinking.tileId) : null;

  return (
    <div
      ref={boardRef}
      className="sti-board-demo sti-board"
      data-dim={targetTileIds.length > 0 || view.legalSinkTileIds.length > 0 || undefined}
      style={{ backgroundImage: `url("${imageMap.surviveTheIsland.board}")` }}
    >
      {view.tiles.map((tile) => {
        const point = stiTilePoint(tile.id);
        const sunk = tile.state === 'sunk';
        return (
          <button
            key={`tile-${tile.id}`}
            type="button"
            data-sti-tile={tile.id}
            className={cn(
              'sti-tile',
              view.legalSinkTileIds.includes(tile.id) && 'sti-tile--sink-target',
              targetTileIds.includes(tile.id) && 'sti-tile--action-target',
            )}
            style={{ left: `${point.left}%`, top: `${point.top}%`, ...hexSize }}
            disabled={sunk}
            aria-label={sunk ? 'เกาะที่จมแล้ว' : `เกาะ ${tile.id + 1}`}
            onClick={() => onTileClick(tile.id)}
          >
            {!sunk ? (
              <img
                className="sti-tile__image"
                src={imageMap.surviveTheIsland.terrain[tile.terrain]}
                alt=""
              />
            ) : null}
            {tile.state === 'volcano' ? (
              <img
                className="sti-marker"
                style={{ left: '50%', top: '50%', width: '78%', height: '78%' }}
                src={imageMap.surviveTheIsland.effects.volcano}
                alt="ภูเขาไฟ"
              />
            ) : null}
          </button>
        );
      })}

      {sinking && sinkingTile && sinkingPoint ? (
        <div
          key={`sink-${sinking.id}`}
          aria-hidden
          className="sti-sink"
          data-keep={sinking.back.kind === 'ability' || undefined}
          style={{ left: `${sinkingPoint.left}%`, top: `${sinkingPoint.top}%`, ...hexSize }}
          onAnimationEnd={(event) => {
            if (event.target !== event.currentTarget) return;
            const tile = boardRef.current?.querySelector(`[data-sti-tile="${sinking.tileId}"]`);
            onSinkingEnd(sinking, tile?.getBoundingClientRect() ?? null);
          }}
        >
          <span className="sti-sink__face sti-sink__face--front">
            <img
              className="sti-tile__image"
              src={imageMap.surviveTheIsland.terrain[sinkingTile.terrain]}
              alt=""
            />
          </span>
          <span className="sti-sink__face sti-sink__face--back">
            <img src={stiTileRevealCard(sinking.back).src} alt="" />
          </span>
        </div>
      ) : null}

      {availableWaterSpaces.map((waterSpaceId) => {
        const point = stiWaterPoint(waterSpaceId);
        if (!point) return null;
        const isTarget = targetWaterIds.includes(waterSpaceId);
        const isSetupTarget =
          view.phase === 'setup_rafts' && view.canAct && setupRaftWaterIds.includes(waterSpaceId);
        return (
          <button
            key={`water-${waterSpaceId}`}
            type="button"
            className={cn(
              'sti-water',
              (isTarget || isSetupTarget) && 'sti-water--target',
              view.pendingRepellent?.waterSpaceId === waterSpaceId && 'sti-water--threat',
            )}
            style={{ left: `${point.left}%`, top: `${point.top}%`, ...hexSize }}
            disabled={view.phase === 'setup_rafts' && view.canAct && !isSetupTarget}
            tabIndex={isTarget || isSetupTarget ? 0 : -1}
            onClick={() => onWaterClick(waterSpaceId)}
            aria-label={isTarget || isSetupTarget ? 'ช่องน้ำ (เลือกได้)' : 'ช่องน้ำ'}
          />
        );
      })}

      {view.rafts.map((raft) => {
        const spot = spots.rafts.get(raft.id);
        if (!spot || raft.waterSpaceId == null) return null;
        const selected = view.phase === 'action' && selectedRaftId === raft.id;
        const actionable =
          raftIsActionable(raft, view, myId, selectedAbility) || boardableRaftId === raft.id;
        const passThrough =
          tokensInert ||
          (pickingDestination && targetWaterIds.includes(raft.waterSpaceId) && !selected);
        return (
          <motion.button
            key={`raft-${raft.id}`}
            type="button"
            className="sti-token sti-token--raft"
            data-selected={selected || undefined}
            data-actionable={actionable || undefined}
            data-inert={!actionable || passThrough || undefined}
            initial={false}
            animate={{ left: `${spot.left}%`, top: `${spot.top}%` }}
            transition={move}
            disabled={!actionable}
            onClick={(event) => {
              event.stopPropagation();
              onRaftClick(raft.id);
            }}
            aria-label={tokenLabel('แพ', selected, actionable)}
            aria-pressed={selected}
          >
            <img src={stiArt.tokens.raft} alt="" draggable={false} />
          </motion.button>
        );
      })}

      {view.creatures.map((creature) => {
        // It surfaces once the tile above it has gone under.
        if (creature.waterSpaceId === sinkingWater) return null;
        const spot = spots.creatures.get(creature.id);
        if (!spot) return null;
        const selected =
          (view.phase === 'action' || view.phase === 'creatures') &&
          selectedCreatureId === creature.id;
        const actionable = creatureIsActionable(
          creature,
          view,
          selectedAbility,
          movableCreatureIds,
        );
        const passThrough =
          tokensInert ||
          (pickingDestination && targetWaterIds.includes(creature.waterSpaceId) && !selected);
        const threat = view.pendingRepellent?.creatureId === creature.id;
        return (
          <motion.button
            key={`creature-${creature.id}`}
            type="button"
            className="sti-token sti-token--creature"
            data-selected={selected || undefined}
            data-actionable={actionable || undefined}
            data-inert={!actionable || passThrough || undefined}
            data-threat={threat ? 'actor' : undefined}
            style={{ scale: spot.scale }}
            initial={false}
            animate={{ left: `${spot.left}%`, top: `${spot.top}%` }}
            transition={move}
            disabled={!actionable}
            onClick={(event) => {
              event.stopPropagation();
              if (actionable) onCreatureClick(creature.id);
            }}
            aria-label={tokenLabel(STI_CREATURE_LABEL[creature.kind], selected, actionable)}
            aria-pressed={selected}
          >
            <img src={stiCreatureSrc(creature.kind)} alt="" draggable={false} />
          </motion.button>
        );
      })}

      {view.adventurers.map((adventurer) => {
        const spot = spots.adventurers.get(adventurer.id);
        if (!spot) return null;
        const selected = view.phase === 'action' && selectedAdventurerId === adventurer.id;
        const actionable = adventurerIsActionable(adventurer, view, myId, selectedAbility);
        const onTarget =
          (adventurer.tileId != null && targetTileIds.includes(adventurer.tileId)) ||
          (adventurer.waterSpaceId != null && targetWaterIds.includes(adventurer.waterSpaceId));
        const passThrough = tokensInert || (pickingDestination && onTarget && !selected);
        const threat =
          view.pendingRepellent != null &&
          isThreatenedByPendingRepellent(adventurer, view.pendingRepellent);
        const treasure = view.myAdventurerTreasures[adventurer.id];
        return (
          <motion.button
            key={`adv-${adventurer.id}`}
            type="button"
            className="sti-token sti-token--adventurer"
            data-selected={selected || undefined}
            data-actionable={actionable || undefined}
            data-inert={!actionable || passThrough || undefined}
            data-threat={threat ? 'victim' : undefined}
            data-swimming={
              (adventurer.waterSpaceId != null && adventurer.aboardRaftId == null) || undefined
            }
            initial={false}
            animate={{ left: `${spot.left}%`, top: `${spot.top}%`, scale: spot.scale }}
            transition={move}
            disabled={!actionable}
            onClick={(event) => {
              event.stopPropagation();
              if (actionable) onAdventurerClick(adventurer.id);
            }}
            aria-label={tokenLabel(
              treasure != null ? `ผจญภัยของคุณ สมบัติ ${treasure}` : 'ผจญภัย',
              selected,
              actionable,
            )}
            aria-pressed={selected}
            {...flyAnchor(stiAnchor.adventurer(adventurer.id))}
          >
            <img src={stiAdventurerSrc(adventurer.color)} alt="" draggable={false} />
            {treasure != null ? <span className="sti-token__treasure">{treasure}</span> : null}
          </motion.button>
        );
      })}

      {ghosts.map((ghost) => (
        <span
          key={ghost.key}
          aria-hidden
          className="sti-ghost"
          data-kind={ghost.kind}
          data-style={ghost.style}
          data-late={ghost.late || undefined}
          style={
            {
              left: `${ghost.spot.left}%`,
              top: `${ghost.spot.top}%`,
              width: `${GHOST_WIDTH[ghost.kind]}%`,
              '--sti-scale': ghost.spot.scale,
            } as CSSProperties
          }
          onAnimationEnd={() => onGhostEnd(ghost.key)}
        >
          <img src={ghost.src} alt="" draggable={false} />
        </span>
      ))}

      {placement ? (
        <PlacedMarker
          key={`placed-${placement.id}`}
          placement={placement}
          name={view.players.find((player) => player.id === placement.playerId)?.name ?? ''}
          onEnd={onPlacementEnd}
        />
      ) : null}
    </div>
  );
}
