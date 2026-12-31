import { useEffect, useMemo, useState } from 'react';
import type {
  SurviveTheIslandAbility,
  SurviveTheIslandAction,
  SurviveTheIslandCreatureKind,
  SurviveTheIslandReveal,
  SurviveTheIslandWaterSpace,
} from 'shared';
import {
  SURVIVE_THE_ISLAND_COLORS,
  SURVIVE_THE_ISLAND_RESCUE_WATER_SPACES,
  SURVIVE_THE_ISLAND_WATER_CELLS,
  surviveTheIslandAdjacentIslandTiles,
  surviveTheIslandAdjacentWaterSpaces,
  surviveTheIslandTileIdForWaterSpace,
  surviveTheIslandWaterNeighboursForTile,
  surviveTheIslandWaterSpaceForTile,
} from 'shared';
import {
  ActionBar,
  EventFeed,
  GameTable,
  GameTopBar,
  Notice,
  Standings,
  TurnBanner,
  fly,
  seatAnchor,
  useFlightsOnChange,
} from '../../components/game-kit';
import { GameOverModal } from '../../components/game-shell';
import { Button } from '../../components/ui';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import {
  STI_ABILITY_LABEL,
  STI_CREATURE_LABEL,
  STI_TERRAIN_LABEL,
  stiAbilitySrc,
  stiAdventurerSrc,
  stiArt,
  stiCreatureSrc,
  stiPhaseMeta,
  stiTerrainSrc,
} from './art';
import { StiBoard } from './components/StiBoard';
import { StiHand } from './components/StiHand';
import { StiSeats, type StiSeatInfo } from './components/StiSeats';
import { StiTrack } from './components/StiTrack';
import { SurviveTheIslandRaftBoardingModal } from './components/SurviveTheIslandRaftBoardingModal';
import {
  creatureDieMoveKind,
  hasStiDecisionInterrupt,
  isActionPhaseAct,
  isCreatureMoveTarget,
  isSelectingCreatureMove,
  playerControlsRaft,
  stiAnchor,
  stiSpots,
  type StiCreature,
  type StiView,
} from './stiBoard';
import './survive-the-island-layout-demo.css';
import './survive-the-island.css';
import { stiTileRevealCard } from './tileRevealCopy';
import { useStiEvents } from './useStiEvents';

type Props = {
  gameState: StiView;
  myId: string;
  sendAction: (action: unknown) => void;
  onLeave: () => void;
  onRestart?: () => void;
};

const GAME_OVER_TITLE_ID = 'sti-game-over';
const RESCUE_FLY_MS = 1300;
const ABILITY_FLY_MS = 1200;

/** Quick-to-slow face swaps, then the real roll is asked from the server. */
const CREATURE_DIE_ROLL_TICKS = [90, 90, 100, 110, 130, 150, 180, 220, 260];
const CREATURE_DIE_FACES = ['sea-serpent', 'shark', 'kaiju'] as const;

function randomCreatureDieFace(): SurviveTheIslandCreatureKind {
  return CREATURE_DIE_FACES[Math.floor(Math.random() * CREATURE_DIE_FACES.length)]!;
}

function reducedMotion() {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function creatureMovePrompt(
  kind: SurviveTheIslandCreatureKind,
  selectedCreatureId: string | null,
  movableCreatureCount: number,
  selectedCreatureHasDestinations: boolean,
): string {
  const label = STI_CREATURE_LABEL[kind];
  if (movableCreatureCount === 0) return `${label}ขยับไม่ได้ — ไม่มีช่องปลายทาง`;
  if (selectedCreatureId && !selectedCreatureHasDestinations)
    return `ตัวนี้ขยับไม่ได้ — เลือก${label}ตัวอื่น`;
  const where = kind === 'kaiju' ? 'ช่องน้ำหรือเกาะปลายทาง' : 'ช่องน้ำปลายทาง';
  return selectedCreatureId ? `แตะ${where}ของ${label}` : `แตะ${label}บนกระดาน แล้วเลือก${where}`;
}

/** The plain adventurers that leave the board for a seat when they are rescued. */
function rescueFlights(prev: StiView, next: StiView) {
  for (const adventurer of next.adventurers) {
    if (!adventurer.rescued) continue;
    const before = prev.adventurers.find((item) => item.id === adventurer.id);
    if (!before || before.rescued) continue;
    fly({
      node: <img className="sti-fly" src={stiAdventurerSrc(adventurer.color)} alt="" />,
      from: stiAnchor.adventurer(adventurer.id),
      to: seatAnchor(adventurer.playerId),
      duration: RESCUE_FLY_MS,
    });
  }
}

export function SurviveTheIslandGame({
  gameState: view,
  myId,
  sendAction,
  onLeave,
  onRestart,
}: Props) {
  const over = view.phase === 'game_over';
  const isMyTurn = view.activePlayerId === myId && view.canAct;
  useYourTurnToast(isMyTurn, !over);
  const events = useStiEvents(view, myId);
  useFlightsOnChange(view, rescueFlights);

  const [selectedAdventurerId, setSelectedAdventurerId] = useState<string | null>(null);
  const [selectedSetupAdventurerId, setSelectedSetupAdventurerId] = useState<string | null>(null);
  const [selectedRaftId, setSelectedRaftId] = useState<string | null>(null);
  const [selectedCreatureId, setSelectedCreatureId] = useState<string | null>(null);
  const [selectedAbility, setSelectedAbility] = useState<SurviveTheIslandAbility | null>(null);
  const [rollingFace, setRollingFace] = useState<SurviveTheIslandCreatureKind | null>(null);
  const [rollSource, setRollSource] = useState<'ability' | 'phase'>('phase');
  const rolling = rollingFace != null;

  // A new step of the turn starts with nothing picked; a rolled creature that is the
  // only one of its kind is picked for you.
  const dieKind = view.canAct ? creatureDieMoveKind(view) : null;
  const stepKey = `${view.activePlayerId}:${view.phase}:${dieKind ?? ''}`;
  const [lastStepKey, setLastStepKey] = useState(stepKey);
  if (stepKey !== lastStepKey) {
    setLastStepKey(stepKey);
    setSelectedAdventurerId(null);
    setSelectedRaftId(null);
    setSelectedAbility(null);
    const matches = dieKind ? view.creatures.filter((creature) => creature.kind === dieKind) : [];
    setSelectedCreatureId(matches.length === 1 ? matches[0]!.id : null);
  }

  const selected = selectedAdventurerId
    ? view.adventurers.find((item) => item.id === selectedAdventurerId)
    : null;
  const activePlayer = view.players.find((player) => player.id === view.activePlayerId);
  const myUnplacedAdventurers = useMemo(
    () =>
      view.adventurers.filter(
        (item) =>
          item.playerId === myId &&
          item.tileId == null &&
          item.waterSpaceId == null &&
          !item.eliminated &&
          !item.rescued,
      ),
    [view.adventurers, myId],
  );
  const selectedSetupAdventurer =
    myUnplacedAdventurers.find((item) => item.id === selectedSetupAdventurerId) ?? null;
  const send = (action: SurviveTheIslandAction) => sendAction(action);

  const finishCreatureDieRoll = (source: 'ability' | 'phase') => {
    setRollingFace(null);
    if (source === 'ability') {
      send({ type: 'use-ability', ability: 'creature-die' });
      setSelectedAbility(null);
      return;
    }
    send({ type: 'roll-creature' });
  };
  const startCreatureDieRoll = () => {
    if (rolling || !view.canAct) return;
    if (view.pendingCreatureDie || hasStiDecisionInterrupt(view)) return;
    let source: 'ability' | 'phase';
    if (view.phase === 'action' && selectedAbility === 'creature-die') source = 'ability';
    else if (
      (view.phase === 'rising_waters' && view.risingWatersSunk >= view.risingWatersTilesToSink) ||
      (view.phase === 'creatures' && view.creatureToMove == null)
    )
      source = 'phase';
    else return;
    // Do not hold the turn for an animation nobody will see.
    if (reducedMotion() || document.hidden) {
      finishCreatureDieRoll(source);
      return;
    }
    setRollSource(source);
    setRollingFace(randomCreatureDieFace());
  };
  useEffect(() => {
    if (!rolling) return;
    const timers: number[] = [];
    let elapsed = 0;
    for (const tick of CREATURE_DIE_ROLL_TICKS) {
      elapsed += tick;
      timers.push(window.setTimeout(() => setRollingFace(randomCreatureDieFace()), elapsed));
    }
    const land = () => finishCreatureDieRoll(rollSource);
    timers.push(window.setTimeout(land, elapsed + 320));
    const onVisibilityChange = () => {
      if (document.hidden) land();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      timers.forEach((timer) => window.clearTimeout(timer));
    };
    // The roll runs once from start to landing, whatever arrives meanwhile.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rolling]);

  const canMoveSelected =
    selected?.playerId === myId &&
    view.phase === 'action' &&
    view.canAct &&
    view.pendingCreatureDie == null &&
    !hasStiDecisionInterrupt(view);
  const myUnplacedRafts = view.rafts.filter(
    (raft) => raft.playerId === myId && raft.waterSpaceId == null,
  );
  const myUnplacedRaft = myUnplacedRafts[0];
  const sinkingTerrain = view.legalSinkTileIds.length
    ? (view.tiles.find((tile) => tile.id === view.legalSinkTileIds[0])?.terrain ?? null)
    : null;
  const availableWaterSpaces = useMemo(
    () => [
      ...SURVIVE_THE_ISLAND_WATER_CELLS.map((cell) => cell.id),
      ...view.tiles
        .filter((tile) => tile.state === 'sunk')
        .map((tile) => surviveTheIslandWaterSpaceForTile(tile.id)),
    ],
    [view.tiles],
  );
  const spots = useMemo(
    () => stiSpots({ adventurers: view.adventurers, rafts: view.rafts, creatures: view.creatures }),
    [view.adventurers, view.rafts, view.creatures],
  );

  const reachableWaterTargets = (origin: string, range: number): string[] => {
    const distances = new Map<string, number>([[origin, 0]]);
    const queue = [origin];
    while (queue.length) {
      const current = queue.shift()!;
      const distance = distances.get(current)!;
      if (distance >= range) continue;
      for (const neighbour of surviveTheIslandAdjacentWaterSpaces(current, availableWaterSpaces)) {
        if (!distances.has(neighbour)) {
          distances.set(neighbour, distance + 1);
          queue.push(neighbour);
        }
      }
    }
    return [...distances.keys()].filter((waterSpaceId) => waterSpaceId !== origin);
  };

  const isKaijuSpace = (spaceId: string): boolean =>
    view.creatures.some(
      (creature) => creature.kind === 'kaiju' && creature.waterSpaceId === spaceId,
    );

  const availableKaijuSpace = (spaceId: string): boolean => {
    if (availableWaterSpaces.includes(spaceId)) return true;
    const tileId = surviveTheIslandTileIdForWaterSpace(spaceId);
    return tileId != null && view.tiles[tileId]?.state === 'island';
  };

  const adjacentKaijuSpaces = (spaceId: string): string[] => {
    const tileId = surviveTheIslandTileIdForWaterSpace(spaceId);
    if (tileId != null && view.tiles[tileId]?.state === 'island') {
      return [
        ...surviveTheIslandAdjacentIslandTiles(tileId)
          .filter((id) => view.tiles[id]?.state === 'island')
          .map(surviveTheIslandWaterSpaceForTile),
        ...surviveTheIslandWaterNeighboursForTile(tileId, availableWaterSpaces),
      ];
    }
    return [
      ...surviveTheIslandAdjacentWaterSpaces(spaceId, availableWaterSpaces),
      ...view.tiles
        .filter(
          (tile) =>
            tile.state === 'island' &&
            surviveTheIslandWaterNeighboursForTile(tile.id, availableWaterSpaces).includes(spaceId),
        )
        .map((tile) => surviveTheIslandWaterSpaceForTile(tile.id)),
    ];
  };

  const reachableKaijuTargets = (origin: string): string[] => {
    const distances = new Map<string, number>([[origin, 0]]);
    const queue = [origin];
    while (queue.length) {
      const current = queue.shift()!;
      const distance = distances.get(current)!;
      if (distance >= 2) continue;
      for (const neighbour of adjacentKaijuSpaces(current)) {
        if (!distances.has(neighbour) && availableKaijuSpace(neighbour)) {
          distances.set(neighbour, distance + 1);
          queue.push(neighbour);
        }
      }
    }
    return [...distances.keys()].filter((spaceId) => spaceId !== origin);
  };

  /** Same-space board only — swimming into a full-raft hex is allowed. */
  const raftHasBoardingSeat = (waterSpaceId: string): boolean => {
    const raft = view.rafts.find((item) => item.waterSpaceId === waterSpaceId);
    if (!raft) return false;
    return (
      view.adventurers.filter(
        (adventurer) =>
          !adventurer.eliminated && !adventurer.rescued && adventurer.aboardRaftId === raft.id,
      ).length < 3
    );
  };

  const legalWaterTargetIds = useMemo(() => {
    if (selectedAbility === 'dive') {
      if (!selectedCreatureId) return [];
      const creature = view.creatures.find((item) => item.id === selectedCreatureId);
      if (!creature) return [];
      return availableWaterSpaces.filter((id) => {
        if (id === creature.waterSpaceId) return false;
        if (view.creatures.some((other) => other.id !== creature.id && other.waterSpaceId === id))
          return false;
        if (view.rafts.some((raft) => raft.waterSpaceId === id)) return false;
        if (
          view.adventurers.some(
            (adventurer) =>
              !adventurer.eliminated && !adventurer.rescued && adventurer.waterSpaceId === id,
          )
        )
          return false;
        return true;
      });
    }
    if (selectedRaftId) {
      const raft = view.rafts.find((item) => item.id === selectedRaftId);
      return raft?.waterSpaceId
        ? reachableWaterTargets(raft.waterSpaceId, selectedAbility === 'paddle' ? 2 : 1).filter(
            (id) =>
              !isKaijuSpace(id) && !view.creatures.some((creature) => creature.waterSpaceId === id),
          )
        : [];
    }
    if (selected && selected.tileId != null)
      return surviveTheIslandWaterNeighboursForTile(selected.tileId, availableWaterSpaces).filter(
        (id) => !isKaijuSpace(id),
      );
    if (selectedCreatureId && isSelectingCreatureMove(view)) {
      const creature = view.creatures.find((item) => item.id === selectedCreatureId);
      return creature
        ? creature.kind === 'kaiju'
          ? reachableKaijuTargets(creature.waterSpaceId).filter((id) =>
              availableWaterSpaces.includes(id),
            )
          : reachableWaterTargets(
              creature.waterSpaceId,
              creature.kind === 'sea-serpent' ? 1 : 2,
            ).filter((id) => !isKaijuSpace(id))
        : [];
    }
    if (selected?.waterSpaceId && selectedAbility === 'dolphin')
      return reachableWaterTargets(selected.waterSpaceId, 2).filter((id) => !isKaijuSpace(id));
    if (selected?.waterSpaceId && selected.aboardRaftId != null)
      return reachableWaterTargets(selected.waterSpaceId, 1).filter((id) => !isKaijuSpace(id));
    if (selected?.waterSpaceId && selected.aboardRaftId == null) {
      const targets = reachableWaterTargets(selected.waterSpaceId, 1).filter(
        (waterSpaceId) => !isKaijuSpace(waterSpaceId),
      );
      const raftHere = view.rafts.some((raft) => raft.waterSpaceId === selected.waterSpaceId);
      if (
        raftHere &&
        raftHasBoardingSeat(selected.waterSpaceId) &&
        !targets.includes(selected.waterSpaceId)
      ) {
        targets.push(selected.waterSpaceId);
      }
      return targets;
    }
    return [];
  }, [
    availableWaterSpaces,
    selected,
    selectedAbility,
    selectedCreatureId,
    selectedRaftId,
    view.adventurers,
    view.creatures,
    view.pendingCreatureDie,
    view.phase,
    view.rafts,
  ]);

  const legalSetupRaftWaterSpaceIds = useMemo(
    () =>
      availableWaterSpaces.filter(
        (waterSpaceId) =>
          !view.rafts.some((raft) => raft.waterSpaceId === waterSpaceId) &&
          view.tiles.some(
            (tile) =>
              tile.state === 'island' &&
              surviveTheIslandWaterNeighboursForTile(tile.id, availableWaterSpaces).includes(
                waterSpaceId,
              ),
          ),
      ),
    [availableWaterSpaces, view.rafts, view.tiles],
  );

  const legalIslandTargetIds = useMemo(() => {
    if (selectedCreatureId && isSelectingCreatureMove(view)) {
      const creature = view.creatures.find((item) => item.id === selectedCreatureId);
      return creature?.kind === 'kaiju'
        ? reachableKaijuTargets(creature.waterSpaceId)
            .map(surviveTheIslandTileIdForWaterSpace)
            .filter(
              (tileId): tileId is number =>
                tileId != null && view.tiles[tileId]?.state === 'island',
            )
        : [];
    }
    if (!selected) return [];
    if (selected.tileId != null)
      return surviveTheIslandAdjacentIslandTiles(selected.tileId).filter(
        (tileId) =>
          view.tiles[tileId]?.state === 'island' &&
          !isKaijuSpace(surviveTheIslandWaterSpaceForTile(tileId)),
      );
    if (!selected.waterSpaceId) return [];
    const reachable =
      selectedAbility === 'dolphin'
        ? reachableWaterTargets(selected.waterSpaceId, 2)
        : [selected.waterSpaceId];
    return view.tiles.flatMap((tile) =>
      tile.state === 'island' &&
      !isKaijuSpace(surviveTheIslandWaterSpaceForTile(tile.id)) &&
      surviveTheIslandWaterNeighboursForTile(tile.id, availableWaterSpaces).some((waterSpaceId) =>
        reachable.includes(waterSpaceId),
      )
        ? [tile.id]
        : [],
    );
  }, [
    availableWaterSpaces,
    selected,
    selectedAbility,
    selectedCreatureId,
    view.creatures,
    view.pendingCreatureDie,
    view.phase,
    view.tiles,
  ]);

  const creatureHasDestinations = (creature: StiCreature): boolean => {
    if (creature.kind === 'kaiju') return reachableKaijuTargets(creature.waterSpaceId).length > 0;
    return reachableWaterTargets(
      creature.waterSpaceId,
      creature.kind === 'sea-serpent' ? 1 : 2,
    ).some((id) => !isKaijuSpace(id));
  };
  const movableCreatureIds = useMemo(() => {
    const kind = creatureDieMoveKind(view);
    if (!kind || !isSelectingCreatureMove(view)) return new Set<string>();
    return new Set(
      view.creatures
        .filter((creature) => creature.kind === kind && creatureHasDestinations(creature))
        .map((creature) => creature.id),
    );
  }, [
    availableWaterSpaces,
    view.creatures,
    view.creatureToMove,
    view.pendingCreatureDie,
    view.phase,
    view.tiles,
  ]);

  const onTileClick = (tileId: number) => {
    if (!view.canAct) return;
    if (view.phase === 'setup_adventurers' && selectedSetupAdventurer) {
      send({ type: 'place-adventurer', adventurerId: selectedSetupAdventurer.id, tileId });
      return;
    }
    if (view.phase === 'rising_waters' && view.legalSinkTileIds.includes(tileId)) {
      send({ type: 'sink-tile', tileId });
      return;
    }
    if (
      selectedCreatureId &&
      isSelectingCreatureMove(view) &&
      legalIslandTargetIds.includes(tileId)
    ) {
      send({
        type: 'move-creature',
        creatureId: selectedCreatureId,
        waterSpaceId: surviveTheIslandWaterSpaceForTile(tileId),
      });
      setSelectedCreatureId(null);
      return;
    }
    if (canMoveSelected) {
      if (selectedAbility === 'dolphin') {
        send({ type: 'use-ability', ability: 'dolphin', adventurerId: selected.id, tileId });
        setSelectedAbility(null);
        setSelectedAdventurerId(null);
        return;
      }
      send({ type: 'move-adventurer', adventurerId: selected.id, tileId });
      setSelectedAdventurerId(null);
    }
  };

  const onWaterClick = (waterSpaceId: SurviveTheIslandWaterSpace) => {
    if (view.phase === 'setup_rafts' && view.canAct && myUnplacedRaft) {
      if (!legalSetupRaftWaterSpaceIds.includes(waterSpaceId)) return;
      send({ type: 'place-raft', raftId: myUnplacedRaft.id, waterSpaceId });
      return;
    }
    if (selectedRaftId && view.phase === 'action' && view.canAct) {
      if (!legalWaterTargetIds.includes(waterSpaceId)) return;
      if (selectedAbility === 'paddle') {
        send({ type: 'use-ability', ability: 'paddle', raftId: selectedRaftId, waterSpaceId });
        setSelectedAbility(null);
        setSelectedRaftId(null);
        return;
      }
      send({ type: 'move-raft', raftId: selectedRaftId, waterSpaceId });
      setSelectedRaftId(null);
      return;
    }
    if (selectedCreatureId && isSelectingCreatureMove(view)) {
      if (!legalWaterTargetIds.includes(waterSpaceId)) return;
      send({ type: 'move-creature', creatureId: selectedCreatureId, waterSpaceId });
      setSelectedCreatureId(null);
      return;
    }
    if (
      selectedCreatureId &&
      selectedAbility === 'dive' &&
      view.phase === 'action' &&
      view.canAct
    ) {
      if (!legalWaterTargetIds.includes(waterSpaceId)) return;
      send({ type: 'use-ability', ability: 'dive', creatureId: selectedCreatureId, waterSpaceId });
      setSelectedAbility(null);
      setSelectedCreatureId(null);
      return;
    }
    if (canMoveSelected) {
      if (!legalWaterTargetIds.includes(waterSpaceId)) return;
      if (selectedAbility === 'dolphin') {
        send({ type: 'use-ability', ability: 'dolphin', adventurerId: selected.id, waterSpaceId });
        setSelectedAbility(null);
        setSelectedAdventurerId(null);
        return;
      }
      send({ type: 'move-adventurer', adventurerId: selected.id, waterSpaceId });
      setSelectedAdventurerId(null);
    }
  };

  const onRaftClick = (raftId: string) => {
    if (!isActionPhaseAct(view)) return;
    const raft = view.rafts.find((item) => item.id === raftId);
    if (!raft || raft.waterSpaceId == null) return;
    if (
      selected &&
      canMoveSelected &&
      selected.waterSpaceId === raft.waterSpaceId &&
      selected.aboardRaftId == null &&
      selectedAbility == null
    ) {
      if (!raftHasBoardingSeat(raft.waterSpaceId)) return;
      send({ type: 'move-adventurer', adventurerId: selected.id, waterSpaceId: raft.waterSpaceId });
      setSelectedAdventurerId(null);
      return;
    }
    if (selectedRaftId === raftId) {
      setSelectedRaftId(null);
      return;
    }
    if (!playerControlsRaft(raft, view, myId)) return;
    setSelectedAdventurerId(null);
    // Raft destinations are selected by clicking a neighbouring water hex.
    setSelectedRaftId(raftId);
  };

  const rescueSelectedAdventurer = () => {
    if (!selected || !canMoveSelected) return;
    send({ type: 'rescue-adventurer', adventurerId: selected.id });
    setSelectedAdventurerId(null);
  };

  const selectedCanBeRescued = Boolean(
    selected &&
    selected.waterSpaceId &&
    (SURVIVE_THE_ISLAND_RESCUE_WATER_SPACES as readonly string[]).includes(selected.waterSpaceId) &&
    (selected.aboardRaftId == null ||
      view.rafts.some(
        (raft) => raft.id === selected.aboardRaftId && raft.waterSpaceId === selected.waterSpaceId,
      )),
  );

  const onCreatureClick = (creatureId: string) => {
    const creature = view.creatures.find((item) => item.id === creatureId);
    if (!creature) return;
    if (
      isCreatureMoveTarget(creature, view, movableCreatureIds) ||
      (isActionPhaseAct(view) && selectedAbility === 'dive')
    ) {
      setSelectedCreatureId((current) => (current === creatureId ? null : creatureId));
    }
    if (isActionPhaseAct(view) && selectedAbility === 'repellent') {
      send({ type: 'use-ability', ability: 'repellent', creatureId });
      setSelectedAbility(null);
    }
  };

  const onAdventurerClick = (adventurerId: string) => {
    if (selectedAdventurerId === adventurerId) {
      setSelectedAdventurerId(null);
      return;
    }
    setSelectedRaftId(null);
    if (selectedAbility !== 'dolphin' && selectedAbility != null) setSelectedAbility(null);
    setSelectedAdventurerId(adventurerId);
  };

  const onSelectAbility = (ability: SurviveTheIslandAbility) => {
    if (rolling) return;
    setSelectedAdventurerId(null);
    setSelectedRaftId(null);
    setSelectedCreatureId(null);
    setSelectedAbility((current) => (current === ability ? null : ability));
  };

  const onSinkingEnd = (reveal: SurviveTheIslandReveal, tileRect: DOMRect | null) => {
    events.endSinking();
    if (reveal.back.kind !== 'ability' || !tileRect) return;
    // An ability tile is kept: it goes to whoever turned it over.
    fly({
      node: <img className="sti-fly" src={stiTileRevealCard(reveal.back).src} alt="" />,
      from: tileRect,
      to:
        reveal.playerId === myId
          ? [stiAnchor.hand, seatAnchor(reveal.playerId)]
          : seatAnchor(reveal.playerId),
      duration: ABILITY_FLY_MS,
    });
  };

  // Free island tiles light up while an adventurer is being placed.
  const setupTileIds =
    view.phase === 'setup_adventurers' && view.canAct && selectedSetupAdventurer
      ? view.tiles
          .filter((tile) => tile.state === 'island' && tile.adventurerIds.length === 0)
          .map((tile) => tile.id)
      : [];
  const boardableRaftId =
    selected &&
    canMoveSelected &&
    selectedAbility == null &&
    selected.waterSpaceId != null &&
    selected.aboardRaftId == null &&
    view.movesRemaining > 0 &&
    raftHasBoardingSeat(selected.waterSpaceId)
      ? (view.rafts.find((raft) => raft.waterSpaceId === selected.waterSpaceId)?.id ?? null)
      : null;

  /* ── Words: who acts, and what the viewer should do ─────────────────── */

  const nameOf = (playerId: string) =>
    view.players.find((player) => player.id === playerId)?.name ?? playerId;
  const pendingRepellent = view.pendingRepellent;
  const canDecideRepellent =
    pendingRepellent != null &&
    pendingRepellent.eligiblePlayerIds.includes(myId) &&
    !pendingRepellent.passedPlayerIds.includes(myId);
  const waitingRepellentNames = pendingRepellent
    ? pendingRepellent.eligiblePlayerIds
        .filter((id) => !pendingRepellent.passedPlayerIds.includes(id))
        .map(nameOf)
    : [];
  const selectedRaft = selectedRaftId
    ? view.rafts.find((raft) => raft.id === selectedRaftId)
    : null;
  const selectedCreature = selectedCreatureId
    ? view.creatures.find((creature) => creature.id === selectedCreatureId)
    : null;
  const selectedCreatureHasDestinations =
    selectedCreatureId == null || movableCreatureIds.has(selectedCreatureId);
  const phaseLabel = stiPhaseMeta(view.phase).label;

  let bannerTone: 'you' | 'other' | 'waiting' = isMyTurn ? 'you' : 'other';
  let banner = isMyTurn ? `ตาคุณ — ${phaseLabel}` : `${activePlayer?.name ?? ''} — ${phaseLabel}`;
  if (over) {
    bannerTone = 'waiting';
    banner = 'เกมจบแล้ว';
  } else if (pendingRepellent) {
    bannerTone = canDecideRepellent ? 'you' : 'waiting';
    banner = canDecideRepellent
      ? `${STI_CREATURE_LABEL[pendingRepellent.kind]}บุก — ใช้ไล่สัตว์ไหม?`
      : `รอ ${waitingRepellentNames.join(', ')} ตัดสินใจไล่สัตว์`;
  } else if (view.pendingRaftBoarding) {
    const mine = view.pendingRaftBoarding.decidingPlayerId === myId;
    bannerTone = mine ? 'you' : 'waiting';
    banner = mine
      ? 'เลือกคนขึ้นแพ'
      : `รอ ${nameOf(view.pendingRaftBoarding.decidingPlayerId)} เลือกคนขึ้นแพ`;
  }

  const actionHint = (): string => {
    if (view.pendingCreatureDie) {
      return creatureMovePrompt(
        view.pendingCreatureDie.kind,
        selectedCreatureId,
        movableCreatureIds.size,
        selectedCreatureHasDestinations,
      );
    }
    if (selectedAbility === 'paddle')
      return selectedRaftId ? 'แตะช่องน้ำปลายทาง (ไกลได้ 2 ช่อง)' : 'แตะแพที่จะพาย';
    if (selectedAbility === 'dolphin')
      return selectedAdventurerId ? 'แตะช่องน้ำหรือเกาะปลายทาง' : 'แตะผจญภัยที่กำลังว่ายน้ำ';
    if (selectedAbility === 'dive')
      return selectedCreatureId ? 'แตะช่องน้ำว่างเพื่อย้ายสัตว์' : 'แตะสัตว์ที่จะย้าย';
    if (selectedAbility === 'creature-die') return 'กด «ทอยลูกเต๋า» เพื่อใช้ความสามารถ';
    if (selectedAbility === 'repellent') return 'แตะฉลามหรือไคจูที่อยู่กับผจญภัยของคุณ';
    if (selectedRaftId) return 'แตะช่องน้ำที่ติดกันและว่าง';
    if (selectedAdventurerId) {
      if (selectedCanBeRescued) return 'กด «ขึ้นฝั่ง» เพื่อพาขึ้นเกาะกู้ภัย';
      if (selected?.tileId != null) return 'แตะเกาะที่ติดกัน หรือกระโดดลงน้ำที่ติดเกาะ';
      return 'แตะช่องน้ำที่ติดกัน หรือแตะแพเพื่อขึ้นแพ';
    }
    return `แตะผจญภัยหรือแพของคุณ แล้วแตะปลายทาง — เหลือ ${view.movesRemaining} ครั้ง`;
  };

  let hint: string;
  if (over) hint = view.result?.reason ?? 'เกมจบแล้ว';
  else if (rolling) hint = 'กำลังทอยลูกเต๋าสัตว์ทะเล…';
  else if (pendingRepellent) {
    hint = canDecideRepellent
      ? `${STI_CREATURE_LABEL[pendingRepellent.kind]}อยู่ช่องเดียวกับผจญภัยของคุณ — ใช้ไล่สัตว์เพื่อเอามันออก`
      : waitingRepellentNames.length
        ? `รอ ${waitingRepellentNames.join(', ')} ใช้หรือไม่ใช้ไล่สัตว์`
        : 'รอผลไล่สัตว์';
  } else if (view.pendingRaftBoarding) hint = 'รอเลือกผู้โดยสารขึ้นแพ';
  else if (!view.canAct) hint = `รอ ${activePlayer?.name ?? 'ผู้เล่นอื่น'} — ${phaseLabel}`;
  else if (view.phase === 'setup_adventurers') {
    hint = selectedSetupAdventurer
      ? 'แตะเกาะว่างเพื่อวางผจญภัยที่เลือก'
      : 'เลือกผจญภัย 1 ตัวด้านล่าง แล้วแตะเกาะว่าง';
  } else if (view.phase === 'setup_rafts') hint = 'แตะช่องน้ำที่สว่างเพื่อวางแพ 1 ลำ';
  else if (view.phase === 'rising_waters') {
    hint =
      view.risingWatersSunk < view.risingWatersTilesToSink
        ? `แตะแผ่น${sinkingTerrain ? STI_TERRAIN_LABEL[sinkingTerrain] : 'เกาะ'}ที่สว่างเพื่อจม (${view.risingWatersSunk}/${view.risingWatersTilesToSink})`
        : 'จมครบแล้ว — ทอยลูกเต๋าสัตว์ทะเล';
  } else if (view.phase === 'creatures') {
    hint = view.creatureToMove
      ? creatureMovePrompt(
          view.creatureToMove,
          selectedCreatureId,
          movableCreatureIds.size,
          selectedCreatureHasDestinations,
        )
      : 'ทอยลูกเต๋าเพื่อดูว่าสัตว์ทะเลตัวไหนขยับ';
  } else hint = actionHint();

  /** The piece or tile the hint is about. */
  const trayArt: { src: string; hex: boolean; alt: string } | null = rolling
    ? { src: stiCreatureSrc(rollingFace), hex: false, alt: 'ลูกเต๋าสัตว์ทะเล' }
    : pendingRepellent
      ? {
          src: stiCreatureSrc(pendingRepellent.kind),
          hex: false,
          alt: STI_CREATURE_LABEL[pendingRepellent.kind],
        }
      : !view.canAct || over
        ? null
        : selectedAbility
          ? {
              src: stiAbilitySrc(selectedAbility),
              hex: true,
              alt: STI_ABILITY_LABEL[selectedAbility],
            }
          : selected
            ? { src: stiAdventurerSrc(selected.color), hex: false, alt: 'ผจญภัย' }
            : selectedRaft
              ? { src: stiArt.tokens.raft, hex: false, alt: 'แพ' }
              : selectedCreature
                ? {
                    src: stiCreatureSrc(selectedCreature.kind),
                    hex: false,
                    alt: STI_CREATURE_LABEL[selectedCreature.kind],
                  }
                : view.phase === 'rising_waters' && sinkingTerrain
                  ? {
                      src: stiTerrainSrc(sinkingTerrain),
                      hex: true,
                      alt: STI_TERRAIN_LABEL[sinkingTerrain],
                    }
                  : dieKind
                    ? { src: stiCreatureSrc(dieKind), hex: false, alt: STI_CREATURE_LABEL[dieKind] }
                    : null;

  const dieButton = (label: string, disabled = false) => (
    <Button disabled={disabled || rolling} onClick={startCreatureDieRoll}>
      {rolling ? 'กำลังทอย…' : label}
    </Button>
  );
  const buttons = over ? null : pendingRepellent ? (
    canDecideRepellent ? (
      <>
        <Button variant="secondary" onClick={() => send({ type: 'pass-repellent' })}>
          ไม่ใช้
        </Button>
        <Button
          onClick={() =>
            send({
              type: 'use-ability',
              ability: 'repellent',
              creatureId: pendingRepellent.creatureId,
            })
          }
        >
          ใช้ไล่สัตว์
        </Button>
      </>
    ) : null
  ) : !view.canAct || view.pendingRaftBoarding ? null : view.phase === 'action' &&
    !view.pendingCreatureDie ? (
    <>
      <Button
        variant="secondary"
        onClick={() => send({ type: 'finish-action' })}
        disabled={rolling}
      >
        จบการเดิน
      </Button>
      {selectedAbility === 'creature-die' ? dieButton('ทอยลูกเต๋า') : null}
      {selectedCanBeRescued ? <Button onClick={rescueSelectedAdventurer}>ขึ้นฝั่ง</Button> : null}
    </>
  ) : view.phase === 'creatures' && !view.creatureToMove ? (
    dieButton('ทอยลูกเต๋า')
  ) : view.phase === 'rising_waters' ? (
    dieButton('ทอยลูกเต๋า', view.risingWatersSunk < view.risingWatersTilesToSink)
  ) : null;

  /* ── Seats, hand, standings ─────────────────────────────────────────── */

  const seats: StiSeatInfo[] = view.playerOrder.flatMap((playerId) => {
    const player = view.players.find((item) => item.id === playerId);
    if (!player) return [];
    const own = view.adventurers.filter((item) => item.playerId === playerId);
    const active = !over && playerId === view.activePlayerId;
    const left = own.filter((item) => !item.eliminated && !item.rescued).length;
    return {
      player,
      isMe: playerId === myId,
      active,
      status: active ? phaseLabel : over ? 'จบเกม' : `เหลือ ${left} ตัว`,
      crews: SURVIVE_THE_ISLAND_COLORS.filter((color) =>
        own.some((item) => item.color === color),
      ).map((color) => ({
        color,
        left: own.filter((item) => item.color === color && !item.eliminated && !item.rescued)
          .length,
      })),
      rescued: own.filter((item) => item.rescued).length,
      lost: own.filter((item) => item.eliminated).length,
    };
  });

  const showSetupHand =
    (view.phase === 'setup_adventurers' && myUnplacedAdventurers.length > 0) ||
    (view.phase === 'setup_rafts' && myUnplacedRafts.length > 0);
  const hasHand = !over && (showSetupHand || view.myAbilities.length > 0);
  const tilesLeft = view.tiles.filter((tile) => tile.state === 'island').length;
  const winners = new Set(view.result?.winners ?? []);
  const iWon = winners.has(myId);
  const ranked = [...view.players].sort((a, b) => b.rescuedTreasure - a.rescuedTreasure);

  return (
    <>
      <GameTable
        className="sti-page"
        topBar={
          <GameTopBar
            title="Survive the Island"
            meta={
              <span className="sti-meta">
                <span
                  className="sti-meta__volcanoes"
                  aria-label={`ภูเขาไฟ ${view.volcanoesRevealed} จาก 3 ลูก`}
                  title="ภูเขาไฟครบ 3 ลูก เกมจบ"
                >
                  {[0, 1, 2].map((index) => (
                    <img
                      key={index}
                      src={stiArt.effects.volcano}
                      alt=""
                      data-on={index < view.volcanoesRevealed || undefined}
                    />
                  ))}
                </span>
                <span>เกาะเหลือ {tilesLeft} แผ่น</span>
              </span>
            }
            turn={<TurnBanner tone={bannerTone}>{banner}</TurnBanner>}
            onLeave={onLeave}
            onRestart={onRestart}
          />
        }
        seats={
          <StiSeats
            seats={seats}
            myId={myId}
            log={
              <EventFeed
                events={events.log.map((event) => ({
                  id: event.id,
                  text: (
                    <>
                      <strong>{event.title}</strong> — {event.detail}
                    </>
                  ),
                }))}
                emptyText="ยังไม่มีอะไรเกิดขึ้น"
              />
            }
          />
        }
        notice={
          events.notice ? (
            <Notice
              key={events.notice.id}
              tone={events.notice.tone}
              onDismiss={events.dismissNotice}
              className="sti-note"
            >
              <img
                src={events.notice.src}
                alt=""
                data-hex={events.notice.hex || undefined}
                draggable={false}
              />
              <span>
                <strong>{events.notice.title}</strong>
                <span>{events.notice.detail}</span>
              </span>
            </Notice>
          ) : null
        }
        actions={
          <ActionBar
            steady
            hint={hint}
            tray={
              trayArt ? (
                <img
                  key={rolling ? 'die' : trayArt.src}
                  className="sti-tray"
                  src={trayArt.src}
                  alt={trayArt.alt}
                  data-hex={trayArt.hex || undefined}
                  data-rolling={rolling || undefined}
                  draggable={false}
                />
              ) : undefined
            }
          >
            {buttons}
          </ActionBar>
        }
        dock={
          hasHand ? (
            <StiHand
              view={view}
              unplaced={myUnplacedAdventurers}
              selectedSetupAdventurerId={selectedSetupAdventurer?.id ?? null}
              onSelectSetupAdventurer={(adventurerId) =>
                setSelectedSetupAdventurerId((current) =>
                  current === adventurerId ? null : adventurerId,
                )
              }
              unplacedRafts={myUnplacedRafts.length}
              selectedAbility={selectedAbility}
              canUseAbility={isActionPhaseAct(view) && !rolling}
              onSelectAbility={onSelectAbility}
              onDevAutoPlace={
                import.meta.env.DEV && view.canAct
                  ? () => send({ type: 'dev-auto-place-adventurers' })
                  : undefined
              }
            />
          ) : undefined
        }
      >
        <div className="sti-stage">
          <StiTrack view={view} />
          <div className="sti-fit">
            <StiBoard
              view={view}
              myId={myId}
              spots={spots}
              availableWaterSpaces={availableWaterSpaces}
              targetTileIds={setupTileIds.length ? setupTileIds : legalIslandTargetIds}
              targetWaterIds={legalWaterTargetIds}
              setupRaftWaterIds={legalSetupRaftWaterSpaceIds}
              movableCreatureIds={movableCreatureIds}
              selectedAdventurerId={selectedAdventurerId}
              selectedRaftId={selectedRaftId}
              selectedCreatureId={selectedCreatureId}
              selectedAbility={selectedAbility}
              boardableRaftId={boardableRaftId}
              sinking={events.sinking}
              onSinkingEnd={onSinkingEnd}
              ghosts={events.ghosts}
              onGhostEnd={events.endGhost}
              placement={events.placement}
              onPlacementEnd={events.endPlacement}
              onTileClick={onTileClick}
              onWaterClick={onWaterClick}
              onRaftClick={onRaftClick}
              onCreatureClick={onCreatureClick}
              onAdventurerClick={onAdventurerClick}
            />
          </div>
        </div>
      </GameTable>

      {view.pendingRaftBoarding ? (
        <SurviveTheIslandRaftBoardingModal
          view={view}
          myId={myId}
          onConfirm={(adventurerIds) => send({ type: 'choose-raft-boarding', adventurerIds })}
        />
      ) : null}

      {over && !events.sinking ? (
        <GameOverModal
          titleId={GAME_OVER_TITLE_ID}
          gameId="survive-the-island"
          tone={iWon ? (winners.size > 1 ? 'default' : 'win') : 'lose'}
          celebrate={ranked.some((player) => player.rescuedTreasure > 0)}
          onLeave={onLeave}
          onRestart={onRestart}
        >
          <div className="sti-end">
            <h2 id={GAME_OVER_TITLE_ID} className="sti-end__title">
              {!ranked.some((player) => player.rescuedTreasure > 0)
                ? 'ไม่มีใครรอด'
                : winners.size > 1 && iWon
                  ? 'เสมอ'
                  : iWon
                    ? 'คุณชนะ!'
                    : 'เกาะจมแล้ว'}
            </h2>
            {view.result?.reason ? <p className="sti-end__reason">{view.result.reason}</p> : null}
            <Standings
              ariaLabel="ผลการแข่งขัน"
              rows={ranked.map((player) => {
                const own = view.adventurers.filter((item) => item.playerId === player.id);
                return {
                  id: player.id,
                  playerId: player.id,
                  name: player.name,
                  isMe: player.id === myId,
                  rank:
                    1 +
                    ranked.filter((other) => other.rescuedTreasure > player.rescuedTreasure).length,
                  value: `${player.rescuedTreasure} แต้ม`,
                  detail: `ขึ้นฝั่ง ${own.filter((item) => item.rescued).length} ตัว · สูญหาย ${own.filter((item) => item.eliminated).length} ตัว`,
                };
              })}
            />
          </div>
        </GameOverModal>
      ) : null}
    </>
  );
}
