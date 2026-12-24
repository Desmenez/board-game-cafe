import type {
  CarcassonneBoardTileView,
  CarcassonneLegalMeepleSlot,
  CarcassonneLegalTilePlacement,
  CarcassonneRotation,
  CarcassonneTileLetter,
} from 'shared';
import { CarcassonneMeeple } from '../art/CarcassonneMeeple';
import { CarcassonneTileFace } from '../art/CarcassonneTileFace';
import type { CarcassonneBoardLayout } from '../boardLayout';
import { featureSlotPos } from '../featureSlots';

type Props = {
  board: CarcassonneBoardTileView[];
  layout: CarcassonneBoardLayout;
  legalPlacements?: CarcassonneLegalTilePlacement[];
  preview?: {
    x: number;
    y: number;
    rotation: CarcassonneRotation;
    letter: CarcassonneTileLetter;
    artKey: string;
  } | null;
  lastPlacedTileId?: string | null;
  meepleSlots?: CarcassonneLegalMeepleSlot[];
  onSelectCell?: (x: number, y: number) => void;
  onSelectMeepleSlot?: (slot: CarcassonneLegalMeepleSlot) => void;
  interactive?: boolean;
};

export function CarcassonneBoard({
  board,
  layout,
  legalPlacements = [],
  preview,
  lastPlacedTileId,
  meepleSlots = [],
  onSelectCell,
  onSelectMeepleSlot,
  interactive,
}: Props) {
  const cells = board.map((t) => ({ x: t.x, y: t.y }));
  if (preview) cells.push({ x: preview.x, y: preview.y });
  for (const p of legalPlacements) cells.push({ x: p.x, y: p.y });

  let minX = 0;
  let maxX = 0;
  let minY = 0;
  let maxY = 0;
  for (const c of cells) {
    minX = Math.min(minX, c.x);
    maxX = Math.max(maxX, c.x);
    minY = Math.min(minY, c.y);
    maxY = Math.max(maxY, c.y);
  }
  // Extra margin for placement
  minX -= 1;
  maxX += 1;
  minY -= 1;
  maxY += 1;

  const cols = maxX - minX + 1;
  const rows = maxY - minY + 1;
  const step = layout.tileSize + layout.gap;
  const boardW = cols * step + layout.pad * 2;
  const boardH = rows * step + layout.pad * 2;

  const legalSet = new Set(legalPlacements.map((p) => `${p.x},${p.y}`));
  // Any rotation legal at cell counts as highlight
  const legalAt = (x: number, y: number) => legalSet.has(`${x},${y}`);

  return (
    <div
      className="cc-board relative mx-auto overflow-auto rounded-lg border border-[var(--border-subtle)] bg-[color-mix(in_oklab,var(--bg-elevated)_80%,#3a5a2a)]"
      data-cc-board
      style={{
        width: '100%',
        maxWidth: 720,
        aspectRatio: `${boardW} / ${boardH}`,
      }}
    >
      <div
        className="relative"
        style={{
          width: '100%',
          height: '100%',
          // Use % of this box; tileSize is % of board width concept → convert via pad
        }}
      >
        {board.map((tile) => {
          const left = ((tile.x - minX) * step + layout.pad) * (100 / boardW);
          const top = ((tile.y - minY) * step + layout.pad) * (100 / boardH);
          const sizeW = layout.tileSize * (100 / boardW);
          const sizeH = layout.tileSize * (100 / boardH);
          const isLast = tile.id === lastPlacedTileId;
          return (
            <div
              key={tile.id}
              className={`cc-tile absolute ${isLast ? 'cc-tile--last' : ''}`}
              style={{
                left: `${left}%`,
                top: `${top}%`,
                width: `${sizeW}%`,
                height: `${sizeH}%`,
              }}
              data-cc-placed={tile.id}
            >
              <CarcassonneTileFace
                letter={tile.letter}
                artKey={tile.artKey}
                rotation={tile.rotation}
                isStart={tile.id === 'tile-1'}
                className="h-full w-full overflow-hidden rounded-sm shadow-sm"
              />
              {tile.meeples.map((m) => {
                const pos = featureSlotPos(tile.letter, m.kind, m.featureIndex, tile.rotation);
                return (
                  <div
                    key={m.id}
                    className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-1/2"
                    style={{
                      left: `${pos.left}%`,
                      top: `${pos.top}%`,
                      width: `${layout.meepleSize}%`,
                    }}
                  >
                    <CarcassonneMeeple
                      color={m.color}
                      farmer={m.farmer}
                      className="h-auto w-full"
                    />
                  </div>
                );
              })}
              {isLast &&
                meepleSlots.map((slot) => {
                  const pos = featureSlotPos(
                    tile.letter,
                    slot.kind,
                    slot.featureIndex,
                    tile.rotation,
                  );
                  return (
                    <button
                      key={`${slot.kind}-${slot.featureIndex}`}
                      type="button"
                      className="absolute z-20 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-amber-300 bg-amber-200/70 shadow focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                      style={{
                        left: `${pos.left}%`,
                        top: `${pos.top}%`,
                        width: `${layout.meepleSize * 0.85}%`,
                        aspectRatio: '1',
                      }}
                      title={slot.farmer ? 'วางชาวนา' : `วางบน${slot.kind}`}
                      onClick={() => onSelectMeepleSlot?.(slot)}
                    />
                  );
                })}
            </div>
          );
        })}

        {/* Legal empty cells + preview */}
        {interactive
          ? Array.from({ length: rows * cols }, (_, i) => {
              const x = minX + (i % cols);
              const y = minY + Math.floor(i / cols);
              if (board.some((t) => t.x === x && t.y === y)) return null;
              const isLegal = legalAt(x, y);
              const isPreview = preview && preview.x === x && preview.y === y;
              if (!isLegal && !isPreview) return null;
              const left = ((x - minX) * step + layout.pad) * (100 / boardW);
              const top = ((y - minY) * step + layout.pad) * (100 / boardH);
              const sizeW = layout.tileSize * (100 / boardW);
              const sizeH = layout.tileSize * (100 / boardH);
              return (
                <button
                  key={`c-${x}-${y}`}
                  type="button"
                  className={`absolute overflow-hidden rounded-sm border border-dashed transition ${
                    isPreview
                      ? 'border-amber-300 bg-amber-200/30'
                      : 'border-white/40 bg-white/10 hover:bg-white/20'
                  }`}
                  style={{
                    left: `${left}%`,
                    top: `${top}%`,
                    width: `${sizeW}%`,
                    height: `${sizeH}%`,
                  }}
                  onClick={() => onSelectCell?.(x, y)}
                  aria-label={`วางที่ ${x},${y}`}
                >
                  {isPreview && preview ? (
                    <CarcassonneTileFace
                      letter={preview.letter}
                      artKey={preview.artKey}
                      rotation={preview.rotation}
                      className="h-full w-full opacity-90"
                    />
                  ) : null}
                </button>
              );
            })
          : null}
      </div>
    </div>
  );
}
