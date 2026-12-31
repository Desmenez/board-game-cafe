import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import type { Connect4Cell, Connect4CellCoord, Connect4Color, Connect4LastMove } from 'shared';
import { CONNECT_4_COLS, CONNECT_4_ROWS, connect4LowestEmptyRow } from 'shared';
import { flyAnchor } from '../../components/game-kit';
import { cn } from '../../utils/cn';
import { Connect4Disc } from './components/Connect4Disc';
import { c4Anchor, c4DropMs, type C4MoveAnim } from './connect4View';

const COLS = Array.from({ length: CONNECT_4_COLS }, (_, i) => i);
/** Top row first: `board[0]` is the bottom row. */
const DISPLAY_ROWS = Array.from({ length: CONNECT_4_ROWS }, (_, i) => CONNECT_4_ROWS - 1 - i);

type Props = {
  board: Connect4Cell[][];
  lastMove: Connect4LastMove | null;
  /** The move being shown right now, if any. Its disc is not settled yet. */
  anim: C4MoveAnim | null;
  winningLine: Connect4CellCoord[] | null;
  legalColumns: number[];
  myColor: Connect4Color;
  canAct: boolean;
  onDrop: (col: number) => void;
  /** The falling disc has come to rest. */
  onDropEnd: () => void;
};

export function Connect4Board({
  board,
  lastMove,
  anim,
  winningLine,
  legalColumns,
  myColor,
  canAct,
  onDrop,
  onDropEnd,
}: Props) {
  const pendingTimer = useRef<number | null>(null);
  const [hoverCol, setHoverCol] = useState<number | null>(null);
  const [pendingCol, setPendingCol] = useState<number | null>(null);

  useEffect(() => {
    if (!canAct) setPendingCol(null);
  }, [canAct]);

  useEffect(() => {
    return () => {
      if (pendingTimer.current != null) window.clearTimeout(pendingTimer.current);
    };
  }, []);

  // The line is shown only once the last disc has landed.
  const line = anim == null && winningLine && winningLine.length > 0 ? winningLine : null;
  const winSet = useMemo(
    () => new Set((line ?? []).map((cell) => `${cell.row}:${cell.col}`)),
    [line],
  );
  const stroke = useMemo(() => {
    if (!line) return null;
    const sorted = [...line].sort((a, b) => a.col - b.col || a.row - b.row);
    const a = sorted[0]!;
    const b = sorted[sorted.length - 1]!;
    return {
      x1: a.col + 0.5,
      y1: CONNECT_4_ROWS - 1 - a.row + 0.5,
      x2: b.col + 0.5,
      y2: CONNECT_4_ROWS - 1 - b.row + 0.5,
    };
  }, [line]);

  const legalSet = useMemo(() => new Set(legalColumns), [legalColumns]);
  const locked = pendingCol != null;
  const previewCol = canAct ? (pendingCol ?? hoverCol) : null;
  const previewRow =
    previewCol != null && legalSet.has(previewCol)
      ? connect4LowestEmptyRow(board, previewCol)
      : null;

  const drop = (col: number) => {
    if (!canAct || locked || !legalSet.has(col)) return;
    setPendingCol(col);
    onDrop(col);
    if (pendingTimer.current != null) window.clearTimeout(pendingTimer.current);
    pendingTimer.current = window.setTimeout(() => {
      setPendingCol((current) => (current === col ? null : current));
      pendingTimer.current = null;
    }, 1200);
  };

  return (
    <div className="c4-board" data-over={line != null}>
      <div className="c4-top" aria-hidden>
        {COLS.map((col) => (
          <div key={col} className="c4-top__cell" {...flyAnchor(c4Anchor.top(col))}>
            {previewCol === col && previewRow != null ? (
              <Connect4Disc color={myColor} className="c4-disc--held" />
            ) : null}
          </div>
        ))}
      </div>

      <div className="c4-frame">
        <div className="c4-slots">
          {DISPLAY_ROWS.flatMap((row) =>
            COLS.map((col) => {
              const color = board[row]![col];
              const moving = anim != null && anim.move.row === row && anim.move.col === col;
              const settled = color != null && !moving;
              const isGhost = previewRow === row && previewCol === col && color == null;
              const isLast =
                settled && lastMove != null && lastMove.row === row && lastMove.col === col;
              return (
                <div key={`${row}:${col}`} className="c4-slot">
                  {settled ? (
                    <Connect4Disc
                      color={color}
                      className={cn(
                        winSet.has(`${row}:${col}`) && 'c4-disc--win',
                        isLast && 'c4-disc--last',
                      )}
                    />
                  ) : null}
                  {isGhost ? <Connect4Disc color={myColor} className="c4-disc--ghost" /> : null}
                  {moving && anim.stage === 'drop' && color != null ? (
                    <span
                      className="c4-fall"
                      onAnimationEnd={onDropEnd}
                      style={
                        {
                          '--c4-fall-rows': CONNECT_4_ROWS - row,
                          '--c4-fall-ms': `${c4DropMs(row)}ms`,
                        } as CSSProperties
                      }
                    >
                      <Connect4Disc color={color} />
                    </span>
                  ) : null}
                </div>
              );
            }),
          )}
        </div>

        <div className="c4-mask" aria-hidden />

        {stroke ? (
          <svg
            className="c4-line"
            viewBox={`0 0 ${CONNECT_4_COLS} ${CONNECT_4_ROWS}`}
            aria-hidden
            focusable="false"
          >
            <line {...stroke} pathLength={1} />
          </svg>
        ) : null}

        <div className="c4-hit" onMouseLeave={() => setHoverCol(null)}>
          {COLS.map((col) => {
            const enabled = canAct && !locked && legalSet.has(col);
            return (
              <button
                key={col}
                type="button"
                className={cn('c4-col', hoverCol === col && enabled && 'c4-col--hot')}
                disabled={!enabled}
                aria-label={`หยอดคอลัมน์ ${col + 1}`}
                onMouseEnter={() => setHoverCol(col)}
                onFocus={() => setHoverCol(col)}
                onBlur={() => setHoverCol((current) => (current === col ? null : current))}
                onClick={() => drop(col)}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
