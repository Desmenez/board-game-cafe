import { useMemo, useState, type ReactNode } from 'react';
import {
  coordKey,
  dominoCellsAt,
  halvesForOrientation,
  getKingdominoDomino,
  kingdomBounds,
  type KingdominoColor,
  type KingdominoKingdom,
  type KingdominoLegalPlacement,
  type KingdominoOrientation,
} from 'shared';
import { cn } from '../../../utils/cn';
import {
  kingdominoCastleUrl,
  kingdominoDominoUrls,
  kingdominoStartUrl,
  kingdominoTerrainUrl,
  KINGDOMINO_STUBS,
} from '../art';
import { DEFAULT_KINGDOMINO_LAYOUT, type KingdominoBoardLayout } from '../boardLayout';
import { KINGDOMINO_COLOR_LABEL_TH } from '../labels';

type Props = {
  playerId: string;
  name: string;
  color: KingdominoColor;
  kingdom: KingdominoKingdom;
  gridSize: 5 | 7;
  layout?: KingdominoBoardLayout;
  interactive?: boolean;
  legalPlacements?: KingdominoLegalPlacement[];
  pendingDominoNumber?: number | null;
  preview?: { x: number; y: number; orientation: KingdominoOrientation } | null;
  onCellClick?: (x: number, y: number) => void;
  highlightMine?: boolean;
  className?: string;
};

function Img({
  src,
  stub,
  alt,
  className,
}: {
  src: string;
  stub: string;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  return (
    <img
      src={failed ? stub : src}
      alt={alt}
      className={className}
      draggable={false}
      onError={() => setFailed(true)}
    />
  );
}

export function KingdominoKingdomGrid({
  playerId,
  name,
  color,
  kingdom,
  gridSize,
  layout = DEFAULT_KINGDOMINO_LAYOUT,
  interactive,
  legalPlacements = [],
  pendingDominoNumber,
  preview,
  onCellClick,
  highlightMine,
  className,
}: Props) {
  const bounds = kingdomBounds(kingdom.cells);
  // 5×5 (or 7×7) window. Include the preview so a rotate into open space
  // slides the kingdom until both halves of the domino are on screen.
  let minX = bounds.minX;
  let maxX = bounds.maxX;
  let minY = bounds.minY;
  let maxY = bounds.maxY;
  if (preview) {
    const [a, b] = dominoCellsAt(preview.x, preview.y, preview.orientation);
    minX = Math.min(minX, a.x, b.x);
    maxX = Math.max(maxX, a.x, b.x);
    minY = Math.min(minY, a.y, b.y);
    maxY = Math.max(maxY, a.y, b.y);
  }
  const midX = Math.floor((minX + maxX) / 2);
  const midY = Math.floor((minY + maxY) / 2);
  let originX = midX - Math.floor((gridSize - 1) / 2);
  let originY = midY - Math.floor((gridSize - 1) / 2);
  originX = Math.min(originX, minX);
  originY = Math.min(originY, minY);
  originX = Math.max(originX, maxX - gridSize + 1);
  originY = Math.max(originY, maxY - gridSize + 1);

  const legalAnchors = useMemo(() => {
    const set = new Set<string>();
    for (const p of legalPlacements) {
      const [a, b] = dominoCellsAt(p.x, p.y, p.orientation);
      set.add(coordKey(a.x, a.y));
      set.add(coordKey(b.x, b.y));
    }
    return set;
  }, [legalPlacements]);

  const previewCells = useMemo(() => {
    if (!preview || pendingDominoNumber == null) return null;
    try {
      const def = getKingdominoDomino(pendingDominoNumber);
      const [aPos, bPos] = dominoCellsAt(preview.x, preview.y, preview.orientation);
      const [aCell, bCell] = halvesForOrientation(def, preview.orientation);
      return [
        { ...aPos, cell: aCell },
        { ...bPos, cell: bCell },
      ];
    } catch {
      return null;
    }
  }, [preview, pendingDominoNumber]);

  const cells: { x: number; y: number }[] = [];
  for (let row = 0; row < gridSize; row += 1) {
    for (let col = 0; col < gridSize; col += 1) {
      cells.push({ x: originX + col, y: originY + row });
    }
  }

  return (
    <section
      className={cn('kd-kingdom card', highlightMine && 'kd-kingdom--mine', className)}
      data-kd-kingdom={playerId}
    >
      <header className="kd-kingdom__head">
        <h3 className="m-0 text-sm font-semibold truncate">{name}</h3>
        <span className="text-xs opacity-70">{KINGDOMINO_COLOR_LABEL_TH[color]}</span>
      </header>
      <div
        className="kd-kingdom__grid"
        style={{
          gridTemplateColumns: `repeat(${gridSize}, 1fr)`,
          gap: `${layout.gap}%`,
          padding: `${layout.pad}%`,
        }}
      >
        {cells.map(({ x, y }) => {
          const key = coordKey(x, y);
          const cell = kingdom.cells[key];
          const previewHere = previewCells?.find((p) => p.x === x && p.y === y);
          const legal = interactive && legalAnchors.has(key);
          let content: ReactNode = null;
          if (cell?.kind === 'castle') {
            content = (
              <div className="kd-cell__stack">
                <Img
                  src={kingdominoStartUrl(color)}
                  stub={KINGDOMINO_STUBS.start}
                  alt="ช่องเริ่ม"
                  className="kd-cell__img"
                />
                <Img
                  src={kingdominoCastleUrl(color)}
                  stub={KINGDOMINO_STUBS.castle}
                  alt="ปราสาท"
                  className="kd-cell__castle"
                />
              </div>
            );
          } else if (cell) {
            const halfUrl =
              cell.dominoNumber != null
                ? kingdominoDominoUrls(cell.dominoNumber)[cell.half === 'right' ? 'right' : 'left']
                : kingdominoTerrainUrl(cell.kind, cell.crowns);
            content = (
              <Img
                src={halfUrl}
                stub={KINGDOMINO_STUBS.terrain}
                alt={cell.kind}
                className="kd-cell__img"
              />
            );
          } else if (previewHere && previewHere.cell.kind !== 'castle') {
            const half = previewHere.cell.half === 'right' ? 'right' : 'left';
            const kind = previewHere.cell.kind;
            const url =
              previewHere.cell.dominoNumber != null
                ? kingdominoDominoUrls(previewHere.cell.dominoNumber)[half]
                : kingdominoTerrainUrl(kind, previewHere.cell.crowns);
            content = (
              <Img
                src={url}
                stub={KINGDOMINO_STUBS.terrain}
                alt="ตัวอย่าง"
                className="kd-cell__img kd-cell__img--preview"
              />
            );
          }

          return (
            <button
              key={key}
              type="button"
              className={cn(
                'kd-cell',
                legal && 'kd-cell--legal',
                previewHere && 'kd-cell--preview',
                !interactive && 'kd-cell--static',
              )}
              disabled={!interactive}
              onClick={() => interactive && onCellClick?.(x, y)}
              aria-label={`ช่อง ${x},${y}`}
            >
              {content}
            </button>
          );
        })}
      </div>
    </section>
  );
}
