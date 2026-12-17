import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  CANT_STOP_COLOR_HEX,
  CANT_STOP_COLUMNS,
  type CantStopBustInfo,
  type CantStopColor,
  type CantStopColumn,
  type CantStopPublicPlayer,
} from 'shared';
import { cn } from '../../../utils/cn';
import { cantStopBoardUrl, cantStopImgOnError } from '../art';
import {
  DEFAULT_CANT_STOP_LAYOUT,
  type CantStopBoardLayout,
  type PercentPos,
  cantStopSpacePos,
} from '../boardLayout';

type BoardMarker = {
  id: string;
  playerId: string;
  color: CantStopColor;
  column: CantStopColumn;
  space: number;
  kind: 'permanent' | 'runner' | 'claim';
};

type Props = {
  layout?: CantStopBoardLayout;
  className?: string;
  players: CantStopPublicPlayer[];
  claimedColumns: Partial<Record<CantStopColumn, string>>;
  runners: Partial<Record<CantStopColumn, number>>;
  /** Current turn player — used for runner appear-from (their marker / column base). */
  currentPlayerId?: string | null;
  /** When set, departing runners fade/shrink instead of vanishing. */
  lastBustInfo?: CantStopBustInfo | null;
  highlightColumns?: CantStopColumn[];
  showGuides?: boolean;
  children?: ReactNode;
};

const MOVE_EASE = [0.22, 1, 0.36, 1] as const;
const MOVE_MS = 0.3;
const ENTER_MS = 0.32;
const EXIT_MS = 0.28;
const PULSE_MS = 0.45;

/**
 * Offsets in fractions of `pieceSize`, applied to board left/top %.
 * spread ≥ 1 keeps piece centers at least one diameter apart so a
 * 4-color + runner stack stays fully readable.
 */
function stackOffset(index: number, total: number): { x: number; y: number } {
  if (total <= 1) return { x: 0, y: 0 };
  const spread = 1.08;
  const from = -((total - 1) / 2) * spread;
  return {
    x: from + index * spread,
    y: (index % 2 === 0 ? -1 : 1) * 0.42 * Math.min(1, (total - 1) / 2),
  };
}

function colorForPlayer(
  players: CantStopPublicPlayer[],
  playerId: string | undefined,
): CantStopColor | null {
  if (!playerId) return null;
  return players.find((p) => p.id === playerId)?.color ?? null;
}

function collectMarkers(props: {
  players: CantStopPublicPlayer[];
  claimedColumns: Partial<Record<CantStopColumn, string>>;
  runners: Partial<Record<CantStopColumn, number>>;
  layout: CantStopBoardLayout;
}): BoardMarker[] {
  const markers: BoardMarker[] = [];
  for (const player of props.players) {
    for (const col of CANT_STOP_COLUMNS) {
      const space = player.markers[col];
      if (space == null) continue;
      markers.push({
        id: `perm-${player.id}-${col}`,
        playerId: player.id,
        color: player.color,
        column: col,
        space,
        kind: 'permanent',
      });
    }
  }
  for (const col of CANT_STOP_COLUMNS) {
    const ownerId = props.claimedColumns[col];
    if (!ownerId) continue;
    const owner = props.players.find((p) => p.id === ownerId);
    if (!owner) continue;
    const topSpace = (props.layout.columns[col]?.length ?? 1) - 1;
    markers.push({
      id: `claim-${col}`,
      playerId: owner.id,
      color: owner.color,
      column: col,
      space: topSpace,
      kind: 'claim',
    });
  }
  for (const col of CANT_STOP_COLUMNS) {
    const space = props.runners[col];
    if (space == null) continue;
    markers.push({
      id: `runner-${col}`,
      playerId: '__runner__',
      color: 'yellow',
      column: col,
      space,
      kind: 'runner',
    });
  }
  return markers;
}

function CantStopBoardStub() {
  return (
    <svg
      className="absolute inset-0 h-full w-full"
      viewBox="0 0 100 100"
      preserveAspectRatio="xMidYMid meet"
      aria-hidden
    >
      <defs>
        <linearGradient id="cs-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#5eb0e8" />
          <stop offset="55%" stopColor="#8ec8ef" />
          <stop offset="100%" stopColor="#3d6b45" />
        </linearGradient>
        <linearGradient id="cs-peak" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f4f7fb" />
          <stop offset="45%" stopColor="#c5d0d8" />
          <stop offset="100%" stopColor="#4a7a52" />
        </linearGradient>
      </defs>
      <rect width="100" height="100" fill="#0b1220" />
      <polygon points="50,4 96,50 50,96 4,50" fill="url(#cs-sky)" opacity="0.95" />
      <polygon points="50,10 88,50 50,90 12,50" fill="url(#cs-peak)" />
      <polygon points="50,18 70,50 50,82 30,50" fill="#2f5a38" opacity="0.35" />
    </svg>
  );
}

function markerScreenPos(
  layout: CantStopBoardLayout,
  marker: BoardMarker,
  index: number,
  total: number,
): PercentPos | null {
  const pos = cantStopSpacePos(layout, marker.column, marker.space);
  if (!pos) return null;
  const offset = stackOffset(index, total);
  return {
    left: pos.left + offset.x * layout.pieceSize,
    top: pos.top + offset.y * layout.pieceSize,
  };
}

function runnerAppearFrom(
  layout: CantStopBoardLayout,
  column: CantStopColumn,
  players: CantStopPublicPlayer[],
  currentPlayerId: string | null | undefined,
): PercentPos {
  const owner = currentPlayerId ? players.find((p) => p.id === currentPlayerId) : null;
  const fromSpace = owner?.markers[column] ?? 0;
  return cantStopSpacePos(layout, column, fromSpace) ?? { left: 50, top: 90 };
}

export function CantStopBoard({
  layout = DEFAULT_CANT_STOP_LAYOUT,
  className,
  players,
  claimedColumns,
  runners,
  currentPlayerId = null,
  lastBustInfo = null,
  highlightColumns = [],
  showGuides,
  children,
}: Props) {
  const reduceMotion = useReducedMotion();
  const boardUrl = cantStopBoardUrl();
  const highlight = new Set(highlightColumns);
  const [animateReady, setAnimateReady] = useState(false);
  const [pulsingIds, setPulsingIds] = useState<Set<string>>(() => new Set());
  const [exitingRunners, setExitingRunners] = useState<BoardMarker[]>([]);
  const prevRunnersRef = useRef<Partial<Record<CantStopColumn, number>> | null>(null);
  const prevPermRef = useRef<Map<string, number> | null>(null);
  const seenBustSeqRef = useRef<number | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setAnimateReady(true), 0);
    return () => window.clearTimeout(timer);
  }, []);

  const liveMarkers = useMemo(
    () => collectMarkers({ players, claimedColumns, runners, layout }),
    [players, claimedColumns, runners, layout],
  );

  // Detect stop conversion (runners → permanent) and bust (runners clear + bust seq).
  useEffect(() => {
    const prevRunners = prevRunnersRef.current;
    const prevPerm = prevPermRef.current;

    const nextPerm = new Map<string, number>();
    for (const player of players) {
      for (const col of CANT_STOP_COLUMNS) {
        const space = player.markers[col];
        if (space != null) nextPerm.set(`${player.id}:${col}`, space);
      }
    }

    if (prevRunners == null || prevPerm == null) {
      prevRunnersRef.current = { ...runners };
      prevPermRef.current = nextPerm;
      if (lastBustInfo) seenBustSeqRef.current = lastBustInfo.seq;
      return;
    }

    if (!animateReady || reduceMotion) {
      prevRunnersRef.current = { ...runners };
      prevPermRef.current = nextPerm;
      if (lastBustInfo) seenBustSeqRef.current = lastBustInfo.seq;
      return;
    }

    const bustSeq = lastBustInfo?.seq ?? null;
    const isNewBust = bustSeq != null && bustSeq !== seenBustSeqRef.current;
    if (isNewBust && lastBustInfo) {
      seenBustSeqRef.current = bustSeq;
      const lost: BoardMarker[] = [];
      for (const [colStr, space] of Object.entries(lastBustInfo.lostRunners)) {
        const col = Number(colStr) as CantStopColumn;
        lost.push({
          id: `runner-${col}`,
          playerId: '__runner__',
          color: 'yellow',
          column: col,
          space,
          kind: 'runner',
        });
      }
      if (lost.length > 0) {
        setExitingRunners(lost);
        window.setTimeout(() => setExitingRunners([]), EXIT_MS * 1000 + 40);
      }
    }

    // Stop: runners gone, permanent markers advanced into former runner spaces.
    const pulse = new Set<string>();
    for (const col of CANT_STOP_COLUMNS) {
      const was = prevRunners[col];
      if (was == null || runners[col] != null) continue;
      if (isNewBust) continue;
      for (const player of players) {
        const now = player.markers[col];
        const before = prevPerm.get(`${player.id}:${col}`);
        if (now != null && now === was && before !== now) {
          pulse.add(`perm-${player.id}-${col}`);
        }
      }
    }
    if (pulse.size > 0) {
      setPulsingIds(pulse);
      window.setTimeout(() => setPulsingIds(new Set()), PULSE_MS * 1000 + 40);
    }

    prevRunnersRef.current = { ...runners };
    prevPermRef.current = nextPerm;
  }, [runners, players, lastBustInfo, animateReady, reduceMotion]);

  const displayMarkers = useMemo(() => {
    const byId = new Map(liveMarkers.map((m) => [m.id, m]));
    for (const ghost of exitingRunners) {
      if (!byId.has(ghost.id)) byId.set(ghost.id, ghost);
    }
    return [...byId.values()];
  }, [liveMarkers, exitingRunners]);

  const groups = new Map<string, BoardMarker[]>();
  for (const marker of displayMarkers) {
    const pos = cantStopSpacePos(layout, marker.column, marker.space);
    if (!pos) continue;
    const key = `${marker.column}:${marker.space}`;
    const list = groups.get(key) ?? [];
    list.push(marker);
    groups.set(key, list);
  }

  const indexById = new Map<string, { index: number; total: number }>();
  for (const group of groups.values()) {
    group.forEach((marker, index) => {
      indexById.set(marker.id, { index, total: group.length });
    });
  }

  const knownIdsRef = useRef<Set<string> | null>(null);
  const [appearFromById, setAppearFromById] = useState<Record<string, PercentPos>>({});

  useEffect(() => {
    const ids = new Set(liveMarkers.map((m) => m.id));
    if (knownIdsRef.current == null) {
      knownIdsRef.current = ids;
      return;
    }
    if (!animateReady || reduceMotion) {
      knownIdsRef.current = ids;
      return;
    }
    const fresh: Record<string, PercentPos> = {};
    for (const marker of liveMarkers) {
      if (knownIdsRef.current.has(marker.id)) continue;
      if (marker.kind === 'runner') {
        fresh[marker.id] = runnerAppearFrom(layout, marker.column, players, currentPlayerId);
      }
    }
    knownIdsRef.current = ids;
    if (Object.keys(fresh).length === 0) return;
    setAppearFromById((prev) => ({ ...prev, ...fresh }));
    const timer = window.setTimeout(
      () => {
        setAppearFromById((prev) => {
          const next = { ...prev };
          for (const id of Object.keys(fresh)) delete next[id];
          return next;
        });
      },
      ENTER_MS * 1000 + 40,
    );
    return () => window.clearTimeout(timer);
  }, [liveMarkers, animateReady, reduceMotion, layout, players, currentPlayerId]);

  const duration = reduceMotion || !animateReady ? 0 : MOVE_MS;
  const exitingIds = new Set(exitingRunners.map((m) => m.id));

  return (
    <div
      className={cn(
        'relative aspect-square w-full overflow-hidden rounded-xl border border-white/15 bg-[#0b1220]',
        className,
      )}
    >
      {boardUrl ? (
        <img
          src={boardUrl}
          alt=""
          className="absolute inset-0 h-full w-full object-contain"
          onError={cantStopImgOnError}
          draggable={false}
        />
      ) : null}
      <div hidden={Boolean(boardUrl)} className="absolute inset-0">
        <CantStopBoardStub />
      </div>

      {CANT_STOP_COLUMNS.map((col) => {
        const ownerId = claimedColumns[col];
        if (!ownerId) return null;
        const color = colorForPlayer(players, ownerId);
        if (!color) return null;
        const spaces = layout.columns[col];
        if (!spaces?.length) return null;
        const top = spaces[spaces.length - 1]!;
        const bottom = spaces[0]!;
        const height = Math.abs(bottom.top - top.top) + layout.pieceSize * 1.6;
        const midTop = (top.top + bottom.top) / 2;
        return (
          <div
            key={`claim-tint-${col}`}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full opacity-35"
            style={{
              left: `${top.left}%`,
              top: `${midTop}%`,
              width: `${layout.pieceSize * 1.35}%`,
              height: `${height}%`,
              background: `linear-gradient(180deg, ${CANT_STOP_COLOR_HEX[color]}, transparent 90%)`,
              boxShadow: `0 0 12px ${CANT_STOP_COLOR_HEX[color]}`,
            }}
            aria-hidden
          />
        );
      })}

      {CANT_STOP_COLUMNS.filter((col) => highlight.has(col)).map((col) => {
        const spaces = layout.columns[col];
        if (!spaces?.length) return null;
        const top = spaces[spaces.length - 1]!;
        const bottom = spaces[0]!;
        const height = Math.abs(bottom.top - top.top) + layout.pieceSize * 1.8;
        const midTop = (top.top + bottom.top) / 2;
        return (
          <div
            key={`hl-${col}`}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-amber-300/70 bg-amber-400/20"
            style={{
              left: `${top.left}%`,
              top: `${midTop}%`,
              width: `${layout.pieceSize * 1.55}%`,
              height: `${height}%`,
              boxShadow: '0 0 14px rgba(251, 191, 36, 0.45)',
            }}
            aria-hidden
          />
        );
      })}

      {showGuides
        ? CANT_STOP_COLUMNS.flatMap((col) =>
            (layout.columns[col] ?? []).map((pos, space) => (
              <div
                key={`guide-${col}-${space}`}
                className={cn(
                  'pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-white/50 bg-white/10',
                  highlight.has(col) && 'border-amber-300 bg-amber-400/25',
                )}
                style={{
                  left: `${pos.left}%`,
                  top: `${pos.top}%`,
                  width: `${layout.pieceSize}%`,
                  height: `${layout.pieceSize}%`,
                }}
                title={`${col}·${space}`}
              />
            )),
          )
        : null}

      <AnimatePresence initial={false}>
        {displayMarkers.map((marker) => {
          const stack = indexById.get(marker.id) ?? { index: 0, total: 1 };
          const screen = markerScreenPos(layout, marker, stack.index, stack.total);
          if (!screen) return null;
          const isRunner = marker.kind === 'runner';
          const hex = isRunner ? '#f5f5f0' : CANT_STOP_COLOR_HEX[marker.color];
          const size = layout.pieceSize * (isRunner ? 0.92 : marker.kind === 'claim' ? 1.15 : 1);
          const appearFrom = appearFromById[marker.id];
          const isExiting = exitingIds.has(marker.id);
          const isPulsing = pulsingIds.has(marker.id);
          return (
            <motion.div
              key={marker.id}
              className={cn(
                'cant-stop-marker absolute rounded-full border-2 shadow-md',
                isRunner ? 'border-stone-500/80' : 'border-black/40',
                marker.kind === 'claim' && 'ring-2 ring-white/70',
                isPulsing && 'cant-stop-marker--pulse',
              )}
              style={{
                width: `${size}%`,
                height: `${size}%`,
                background: hex,
                zIndex: isRunner ? 5 : marker.kind === 'claim' ? 4 : 3 + stack.index,
              }}
              initial={
                appearFrom && duration > 0
                  ? {
                      left: `${appearFrom.left}%`,
                      top: `${appearFrom.top}%`,
                      opacity: 0.35,
                      scale: 0.55,
                    }
                  : false
              }
              animate={{
                left: `${screen.left}%`,
                top: `${screen.top}%`,
                opacity: isExiting ? 0 : 1,
                scale: isExiting ? 0.35 : isPulsing ? 1.22 : 1,
              }}
              exit={
                duration > 0
                  ? { opacity: 0, scale: 0.35, transition: { duration: EXIT_MS, ease: MOVE_EASE } }
                  : { opacity: 0, transition: { duration: 0 } }
              }
              transition={{ duration, ease: MOVE_EASE }}
              title={
                isRunner
                  ? `ตัววิ่ง · ${marker.column}`
                  : marker.kind === 'claim'
                    ? `เคลม ${marker.column}`
                    : `${marker.column}`
              }
              aria-hidden
            />
          );
        })}
      </AnimatePresence>

      {children}
    </div>
  );
}
