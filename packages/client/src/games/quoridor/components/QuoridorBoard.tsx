import { useMemo, useState } from 'react';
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
  const [hoverViewWall, setHoverViewWall] = useState<QuoridorWall | null>(null);
  const cell = cellSizePct(layout);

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

        {viewWalls.map((vw, i) => (
          <div
            key={`w-${i}-${vw.orientation}-${vw.r}-${vw.c}`}
            className={cn(
              'pointer-events-none absolute z-[15] rounded-sm bg-[#5c4030]',
              lastViewWall &&
                lastViewWall.r === vw.r &&
                lastViewWall.c === vw.c &&
                lastViewWall.orientation === vw.orientation &&
                'ring-2 ring-white/70',
            )}
            style={wallBarStyle(vw, layout, cell)}
          />
        ))}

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

        {players.map((p) => {
          const view = quoridorToViewCoord(p.position, mySeat);
          const size = (cell * layout.pawnSize) / 100;
          const isTurn = p.id === currentPlayerId;
          return (
            <div
              key={p.id}
              className={cn(
                'pointer-events-none absolute z-20 flex items-center justify-center rounded-full border-2 border-black/35 shadow-md',
                isTurn &&
                  'ring-[3px] ring-[var(--color-pear)] ring-offset-1 ring-offset-transparent',
              )}
              style={{
                left: `${cellCenterPct(view.c, layout)}%`,
                top: `${cellCenterPct(view.r, layout)}%`,
                width: `${size}%`,
                height: `${size}%`,
                background: QUORIDOR_COLOR_HEX[p.color],
                transform: 'translate(-50%, -50%)',
              }}
              title={p.name}
            >
              <span className="text-[0.55rem] font-bold text-white drop-shadow sm:text-[0.65rem]">
                {p.name.slice(0, 1)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
