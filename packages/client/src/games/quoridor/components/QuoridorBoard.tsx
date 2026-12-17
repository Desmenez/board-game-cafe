import { useEffect, useMemo, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import {
  QUORIDOR_SIZE,
  QUORIDOR_WALL_SIZE,
  quoridorIsLegalWallPlacement,
  quoridorSameCoord,
  type QuoridorCoord,
  type QuoridorLastMove,
  type QuoridorPlayer,
  type QuoridorSeat,
  type QuoridorWall,
  type QuoridorWallOrientation,
} from 'shared';
import { cn } from '../../../utils/cn';
import { QUORIDOR_COLOR_HEX } from '../art';
import { DEFAULT_QUORIDOR_LAYOUT, type QuoridorBoardLayout } from '../boardLayout';
import '../quoridor.css';
import {
  quoridorFromViewCoord,
  quoridorFromViewWall,
  quoridorToViewCoord,
  quoridorToViewWall,
} from '../viewCoords';

type Props = {
  players: QuoridorPlayer[];
  walls: QuoridorWall[];
  mySeat: QuoridorSeat;
  currentPlayerId: string;
  legalMoves: QuoridorCoord[];
  lastMove: QuoridorLastMove | null;
  canAct: boolean;
  mode: 'move' | 'wall';
  /** Orientation as shown on screen (view space). */
  wallOrientation: QuoridorWallOrientation;
  layout?: QuoridorBoardLayout;
  className?: string;
  onMove?: (to: QuoridorCoord) => void;
  onPlaceWall?: (wall: QuoridorWall) => void;
  showGuides?: boolean;
};

function cellCenterPct(index: number, layout: QuoridorBoardLayout): number {
  const { pad, cellGap } = layout;
  const inner = 100 - 2 * pad;
  const cell = (inner - (QUORIDOR_SIZE - 1) * cellGap) / QUORIDOR_SIZE;
  return pad + index * (cell + cellGap) + cell / 2;
}

function cellSizePct(layout: QuoridorBoardLayout): number {
  const { pad, cellGap } = layout;
  const inner = 100 - 2 * pad;
  return (inner - (QUORIDOR_SIZE - 1) * cellGap) / QUORIDOR_SIZE;
}

function wallBarStyle(
  viewWall: QuoridorWall,
  layout: QuoridorBoardLayout,
  cell: number,
): { left: string; top: string; width: string; height: string } {
  const t = layout.wallThickness;
  const gap = layout.cellGap;
  if (viewWall.orientation === 'H') {
    const top = cellCenterPct(viewWall.r, layout) + cell / 2 + gap / 2;
    const left = cellCenterPct(viewWall.c, layout) - cell / 2;
    const width = cell * 2 + gap;
    return {
      left: `${left}%`,
      top: `${top - t / 2}%`,
      width: `${width}%`,
      height: `${t}%`,
    };
  }
  const left = cellCenterPct(viewWall.c, layout) + cell / 2 + gap / 2;
  const top = cellCenterPct(viewWall.r, layout) - cell / 2;
  const height = cell * 2 + gap;
  return {
    left: `${left - t / 2}%`,
    top: `${top}%`,
    width: `${t}%`,
    height: `${height}%`,
  };
}

function wallKey(wall: QuoridorWall): string {
  return `${wall.orientation}:${wall.r}:${wall.c}`;
}

/** Manhattan ≥ 2 covers straight jumps (2) and diagonal side-steps (1+1). */
function isJumpMove(from: QuoridorCoord, to: QuoridorCoord): boolean {
  return Math.abs(from.r - to.r) + Math.abs(from.c - to.c) >= 2;
}

function QuoridorPawn({
  player,
  view,
  layout,
  cell,
  isTurn,
  animateMoves,
}: {
  player: QuoridorPlayer;
  view: QuoridorCoord;
  layout: QuoridorBoardLayout;
  cell: number;
  isTurn: boolean;
  animateMoves: boolean;
}) {
  const size = (cell * layout.pawnSize) / 100;
  const prevViewRef = useRef(view);
  const [hopping, setHopping] = useState(false);

  useEffect(() => {
    const prev = prevViewRef.current;
    const moved = prev.r !== view.r || prev.c !== view.c;
    if (moved && animateMoves && isJumpMove(prev, view)) {
      setHopping(true);
      const timer = window.setTimeout(() => setHopping(false), 340);
      prevViewRef.current = view;
      return () => window.clearTimeout(timer);
    }
    prevViewRef.current = view;
    return undefined;
  }, [view.r, view.c, animateMoves]);

  return (
    <div
      className={cn(
        'quoridor-pawn',
        animateMoves && 'quoridor-pawn--animate',
        isTurn && 'ring-[3px] ring-[var(--color-pear)] ring-offset-1 ring-offset-transparent',
      )}
      style={{
        left: `${cellCenterPct(view.c, layout)}%`,
        top: `${cellCenterPct(view.r, layout)}%`,
        width: `${size}%`,
        height: `${size}%`,
        background: QUORIDOR_COLOR_HEX[player.color],
      }}
      title={player.name}
    >
      <div className={cn('quoridor-pawn__face', hopping && 'quoridor-pawn__face--hop')}>
        <span className="text-[0.55rem] font-bold text-white drop-shadow sm:text-[0.65rem]">
          {player.name.slice(0, 1)}
        </span>
      </div>
    </div>
  );
}

function QuoridorWallPiece({
  viewWall,
  layout,
  cell,
  highlight,
  enter,
}: {
  viewWall: QuoridorWall;
  layout: QuoridorBoardLayout;
  cell: number;
  highlight: boolean;
  enter: boolean;
}) {
  return (
    <div
      className={cn(
        'quoridor-wall',
        enter && 'quoridor-wall--enter',
        highlight && 'ring-2 ring-white/70',
      )}
      style={wallBarStyle(viewWall, layout, cell)}
    />
  );
}

export function QuoridorBoard({
  players,
  walls,
  mySeat,
  currentPlayerId,
  legalMoves,
  lastMove,
  canAct,
  mode,
  wallOrientation,
  layout = DEFAULT_QUORIDOR_LAYOUT,
  className,
  onMove,
  onPlaceWall,
  showGuides = false,
}: Props) {
  const reduceMotion = useReducedMotion();
  const [hoverViewWall, setHoverViewWall] = useState<QuoridorWall | null>(null);
  const [animateMoves, setAnimateMoves] = useState(false);
  const knownWallsRef = useRef<Set<string> | null>(null);
  const [enteringWalls, setEnteringWalls] = useState<Set<string>>(() => new Set());
  const cell = cellSizePct(layout);

  // Enable transitions only after the first paint / reconnect snapshot.
  useEffect(() => {
    const timer = window.setTimeout(() => setAnimateMoves(true), 0);
    return () => window.clearTimeout(timer);
  }, []);

  const legalView = useMemo(
    () =>
      new Set(
        legalMoves.map((m) => {
          const v = quoridorToViewCoord(m, mySeat);
          return `${v.r},${v.c}`;
        }),
      ),
    [legalMoves, mySeat],
  );

  const activeHover: QuoridorWall | null = hoverViewWall
    ? { ...hoverViewWall, orientation: wallOrientation }
    : null;
  const hoverLogical = activeHover != null ? quoridorFromViewWall(activeHover, mySeat) : null;
  const hoverLegal =
    hoverLogical != null && quoridorIsLegalWallPlacement(walls, players, hoverLogical);

  const goalHighlights = useMemo(() => {
    return players.flatMap((p) => {
      const color = QUORIDOR_COLOR_HEX[p.color];
      const cells: QuoridorCoord[] =
        p.seat === 'bottom' || p.seat === 'top'
          ? Array.from({ length: QUORIDOR_SIZE }, (_, c) => ({
              r: p.seat === 'bottom' ? 0 : 8,
              c,
            }))
          : Array.from({ length: QUORIDOR_SIZE }, (_, r) => ({
              r,
              c: p.seat === 'left' ? 8 : 0,
            }));
      return cells.map((coord) => ({
        ...quoridorToViewCoord(coord, mySeat),
        color,
      }));
    });
  }, [players, mySeat]);

  const lastMoveView = useMemo(() => {
    if (!lastMove || lastMove.kind !== 'move') return null;
    return {
      from: quoridorToViewCoord(lastMove.from, mySeat),
      to: quoridorToViewCoord(lastMove.to, mySeat),
    };
  }, [lastMove, mySeat]);

  const viewWalls = useMemo(() => walls.map((w) => quoridorToViewWall(w, mySeat)), [walls, mySeat]);

  const lastViewWall = lastMove?.kind === 'wall' ? quoridorToViewWall(lastMove.wall, mySeat) : null;

  useEffect(() => {
    const keys = viewWalls.map(wallKey);
    if (knownWallsRef.current == null) {
      knownWallsRef.current = new Set(keys);
      return;
    }
    if (reduceMotion) {
      for (const key of keys) knownWallsRef.current.add(key);
      return;
    }
    const fresh = keys.filter((key) => !knownWallsRef.current!.has(key));
    if (fresh.length === 0) return;
    for (const key of fresh) knownWallsRef.current.add(key);
    setEnteringWalls((prev) => {
      const next = new Set(prev);
      for (const key of fresh) next.add(key);
      return next;
    });
    const timer = window.setTimeout(() => {
      setEnteringWalls((prev) => {
        const next = new Set(prev);
        for (const key of fresh) next.delete(key);
        return next;
      });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [viewWalls, reduceMotion]);

  const allowPawnAnim = animateMoves && !reduceMotion;

  return (
    <div className={cn('relative mx-auto w-full max-w-lg', className)}>
      <div className="relative aspect-square w-full select-none">
        <div
          className="absolute inset-0 rounded-lg"
          style={{
            background:
              'linear-gradient(145deg, color-mix(in srgb, var(--color-paper-2) 92%, #3d5a4c), color-mix(in srgb, var(--color-paper-3) 85%, #2a4038))',
            boxShadow: 'inset 0 0 0 1px color-mix(in srgb, var(--color-rule) 55%, transparent)',
          }}
        />

        {goalHighlights.map((g) => (
          <div
            key={`goal-${g.r}-${g.c}-${g.color}`}
            className="pointer-events-none absolute z-[2] rounded-sm"
            style={{
              left: `${cellCenterPct(g.c, layout) - cell / 2}%`,
              top: `${cellCenterPct(g.r, layout) - cell / 2}%`,
              width: `${cell}%`,
              height: `${cell}%`,
              background: `color-mix(in srgb, ${g.color} 22%, transparent)`,
            }}
          />
        ))}

        {Array.from({ length: QUORIDOR_SIZE }, (_, vr) =>
          Array.from({ length: QUORIDOR_SIZE }, (_, vc) => {
            const key = `${vr},${vc}`;
            const isLegal = mode === 'move' && canAct && legalView.has(key);
            const isLastFrom =
              lastMoveView != null && quoridorSameCoord(lastMoveView.from, { r: vr, c: vc });
            const isLastTo =
              lastMoveView != null && quoridorSameCoord(lastMoveView.to, { r: vr, c: vc });
            return (
              <button
                key={key}
                type="button"
                disabled={!isLegal}
                aria-label={`ช่องแถว ${vr + 1} คอลัมน์ ${vc + 1}`}
                className={cn(
                  'absolute z-[1] rounded-[0.2rem] border border-black/20 transition',
                  isLegal
                    ? 'cursor-pointer bg-[color-mix(in_srgb,var(--color-pear)_35%,#c8b89a)] ring-2 ring-[var(--color-pear)] hover:brightness-110'
                    : 'bg-[#c4b59a]',
                  isLastTo && 'outline outline-2 outline-offset-[-2px] outline-white/80',
                  isLastFrom && 'ring-1 ring-white/50',
                )}
                style={{
                  left: `${cellCenterPct(vc, layout) - cell / 2}%`,
                  top: `${cellCenterPct(vr, layout) - cell / 2}%`,
                  width: `${cell}%`,
                  height: `${cell}%`,
                }}
                onClick={() => {
                  if (!isLegal) return;
                  onMove?.(quoridorFromViewCoord({ r: vr, c: vc }, mySeat));
                }}
              />
            );
          }),
        )}

        {viewWalls.map((vw) => {
          const key = wallKey(vw);
          return (
            <QuoridorWallPiece
              key={key}
              viewWall={vw}
              layout={layout}
              cell={cell}
              highlight={Boolean(
                lastViewWall &&
                lastViewWall.r === vw.r &&
                lastViewWall.c === vw.c &&
                lastViewWall.orientation === vw.orientation,
              )}
              enter={enteringWalls.has(key)}
            />
          );
        })}

        {mode === 'wall' && activeHover ? (
          <div
            className="pointer-events-none absolute z-[16] rounded-sm opacity-85"
            style={{
              ...wallBarStyle(activeHover, layout, cell),
              background: hoverLegal ? '#3d9e6b' : '#d64545',
            }}
          />
        ) : null}

        {mode === 'wall' && canAct
          ? Array.from({ length: QUORIDOR_WALL_SIZE }, (_, wr) =>
              Array.from({ length: QUORIDOR_WALL_SIZE }, (_, wc) => {
                const viewWall: QuoridorWall = {
                  r: wr,
                  c: wc,
                  orientation: wallOrientation,
                };
                const logical = quoridorFromViewWall(viewWall, mySeat);
                const legal = quoridorIsLegalWallPlacement(walls, players, logical);
                const style = wallBarStyle(viewWall, layout, cell);
                return (
                  <button
                    key={`hit-${wallOrientation}-${wr}-${wc}`}
                    type="button"
                    aria-label={`วางกำแพง ${wallOrientation === 'H' ? 'แนวนอน' : 'แนวตั้ง'} ${wr},${wc}`}
                    className={cn('absolute z-10', showGuides ? 'bg-sky-400/25' : 'bg-transparent')}
                    style={
                      wallOrientation === 'H'
                        ? {
                            ...style,
                            top: `calc(${style.top} - 1.2%)`,
                            height: `calc(${style.height} + 2.4%)`,
                          }
                        : {
                            ...style,
                            left: `calc(${style.left} - 1.2%)`,
                            width: `calc(${style.width} + 2.4%)`,
                          }
                    }
                    onMouseEnter={() => setHoverViewWall(viewWall)}
                    onMouseLeave={() =>
                      setHoverViewWall((cur) =>
                        cur && cur.r === wr && cur.c === wc && cur.orientation === wallOrientation
                          ? null
                          : cur,
                      )
                    }
                    onClick={() => {
                      if (legal) onPlaceWall?.(logical);
                    }}
                  />
                );
              }),
            )
          : null}

        {/* Pawn layer — absolute over the grid so seat rotation stays correct. */}
        {players.map((p) => (
          <QuoridorPawn
            key={p.id}
            player={p}
            view={quoridorToViewCoord(p.position, mySeat)}
            layout={layout}
            cell={cell}
            isTurn={p.id === currentPlayerId}
            animateMoves={allowPawnAnim}
          />
        ))}
      </div>
    </div>
  );
}
