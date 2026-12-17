import type { ReactNode } from 'react';
import {
  CANT_STOP_COLOR_HEX,
  CANT_STOP_COLUMNS,
  type CantStopColor,
  type CantStopColumn,
  type CantStopPublicPlayer,
} from 'shared';
import { cn } from '../../../utils/cn';
import { cantStopBoardUrl, cantStopImgOnError } from '../art';
import {
  DEFAULT_CANT_STOP_LAYOUT,
  type CantStopBoardLayout,
  cantStopSpacePos,
} from '../boardLayout';

type BoardMarker = {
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
  highlightColumns?: CantStopColumn[];
  showGuides?: boolean;
  children?: ReactNode;
};

function colorForPlayer(
  players: CantStopPublicPlayer[],
  playerId: string | undefined,
): CantStopColor | null {
  if (!playerId) return null;
  return players.find((p) => p.id === playerId)?.color ?? null;
}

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

export function CantStopBoard({
  layout = DEFAULT_CANT_STOP_LAYOUT,
  className,
  players,
  claimedColumns,
  runners,
  highlightColumns = [],
  showGuides,
  children,
}: Props) {
  const boardUrl = cantStopBoardUrl();
  const highlight = new Set(highlightColumns);
  const allMarkers = collectMarkers({ players, claimedColumns, runners, layout });

  const groups = new Map<string, BoardMarker[]>();
  for (const marker of allMarkers) {
    const pos = cantStopSpacePos(layout, marker.column, marker.space);
    if (!pos) continue;
    const key = `${marker.column}:${marker.space}`;
    const list = groups.get(key) ?? [];
    list.push(marker);
    groups.set(key, list);
  }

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

      {/* Live pairing highlight (play + lab) — column glow without needing guides */}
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

      {[...groups.entries()].map(([key, group]) => {
        const first = group[0]!;
        const pos = cantStopSpacePos(layout, first.column, first.space);
        if (!pos) return null;
        return group.map((marker, index) => {
          const offset = stackOffset(index, group.length);
          const isRunner = marker.kind === 'runner';
          const hex = isRunner ? '#f5f5f0' : CANT_STOP_COLOR_HEX[marker.color];
          const size = layout.pieceSize * (isRunner ? 0.92 : marker.kind === 'claim' ? 1.15 : 1);
          return (
            <div
              key={`${key}-${marker.kind}-${marker.playerId}-${index}`}
              className={cn(
                'absolute rounded-full border-2 shadow-md',
                isRunner ? 'border-stone-500/80' : 'border-black/40',
                marker.kind === 'claim' && 'ring-2 ring-white/70',
              )}
              style={{
                left: `${pos.left + offset.x * layout.pieceSize}%`,
                top: `${pos.top + offset.y * layout.pieceSize}%`,
                width: `${size}%`,
                height: `${size}%`,
                background: hex,
                transform: 'translate(-50%, -50%)',
                zIndex: isRunner ? 5 : marker.kind === 'claim' ? 4 : 3 + index,
              }}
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
        });
      })}

      {children}
    </div>
  );
}
