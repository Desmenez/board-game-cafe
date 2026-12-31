import {
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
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
import {
  dragPreviewTo,
  halfAt,
  placePreviewAt,
  type KingdominoPivotHalf,
  type KingdominoPreview,
} from '../placement';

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
  previewInvalid?: boolean;
  onCellClick?: (x: number, y: number) => void;
  onPreviewChange?: (placement: KingdominoPreview) => void;
  onRotatePreview?: (x: number, y: number) => void;
  highlightMine?: boolean;
  /** `mini`: a small, read-only picture of the kingdom for a seat. */
  variant?: 'main' | 'mini';
  /** Dominoes still on their way here: their squares stay empty until they land. */
  hiddenDominoes?: ReadonlySet<number>;
  className?: string;
};

const DRAG_THRESHOLD_PX = 8;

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

function cellFromPoint(clientX: number, clientY: number): { x: number; y: number } | null {
  const hit = document.elementFromPoint(clientX, clientY);
  const cell = hit?.closest<HTMLElement>('[data-kd-x][data-kd-y]');
  if (!cell) return null;
  return { x: Number(cell.dataset.kdX), y: Number(cell.dataset.kdY) };
}

function asPreview(
  preview: { x: number; y: number; orientation: KingdominoOrientation } | null | undefined,
): KingdominoPreview | null {
  if (!preview) return null;
  if ('pivotX' in preview && 'pivotY' in preview && 'pivotHalf' in preview) {
    return preview as KingdominoPreview;
  }
  return {
    x: preview.x,
    y: preview.y,
    orientation: preview.orientation,
    pivotX: preview.x,
    pivotY: preview.y,
    pivotHalf: 'left',
  };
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
  previewInvalid,
  onCellClick,
  onPreviewChange,
  onRotatePreview,
  highlightMine,
  variant = 'main',
  hiddenDominoes,
  className,
}: Props) {
  const mini = variant === 'mini';
  const livePreview = asPreview(preview);
  const bounds = kingdomBounds(kingdom.cells);
  let minX = bounds.minX;
  let maxX = bounds.maxX;
  let minY = bounds.minY;
  let maxY = bounds.maxY;

  const expandForPlacement = Boolean(interactive && onPreviewChange && legalPlacements.length > 0);
  if (expandForPlacement) {
    for (const p of legalPlacements) {
      const [a, b] = dominoCellsAt(p.x, p.y, p.orientation);
      minX = Math.min(minX, a.x, b.x);
      maxX = Math.max(maxX, a.x, b.x);
      minY = Math.min(minY, a.y, b.y);
      maxY = Math.max(maxY, a.y, b.y);
    }
  }
  if (preview) {
    const [a, b] = dominoCellsAt(preview.x, preview.y, preview.orientation);
    minX = Math.min(minX, a.x, b.x);
    maxX = Math.max(maxX, a.x, b.x);
    minY = Math.min(minY, a.y, b.y);
    maxY = Math.max(maxY, a.y, b.y);
  }

  const spanX = maxX - minX + 1;
  const spanY = maxY - minY + 1;
  const viewSize = expandForPlacement
    ? Math.max(gridSize, spanX, spanY)
    : Math.max(gridSize, preview ? Math.max(spanX, spanY) : gridSize);

  let originX: number;
  let originY: number;
  if (expandForPlacement || (preview && viewSize > gridSize)) {
    originX = minX - Math.floor((viewSize - spanX) / 2);
    originY = minY - Math.floor((viewSize - spanY) / 2);
  } else {
    const midX = Math.floor((minX + maxX) / 2);
    const midY = Math.floor((minY + maxY) / 2);
    originX = midX - Math.floor((viewSize - 1) / 2);
    originY = midY - Math.floor((viewSize - 1) / 2);
    originX = Math.min(originX, minX);
    originY = Math.min(originY, minY);
    originX = Math.max(originX, maxX - viewSize + 1);
    originY = Math.max(originY, maxY - viewSize + 1);
  }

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
  for (let row = 0; row < viewSize; row += 1) {
    for (let col = 0; col < viewSize; col += 1) {
      cells.push({ x: originX + col, y: originY + row });
    }
  }

  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    dragging: boolean;
    fromPreview: boolean;
    grabbedHalf: KingdominoPivotHalf;
    cellX: number;
    cellY: number;
  } | null>(null);
  const [dragging, setDragging] = useState(false);

  const canManipulate = Boolean(interactive && (onPreviewChange || onCellClick));

  const movePreviewTo = (x: number, y: number, grabbedHalf: KingdominoPivotHalf) => {
    if (onPreviewChange) {
      const current = livePreview;
      onPreviewChange(
        current ? dragPreviewTo(current, x, y, grabbedHalf) : placePreviewAt(null, x, y),
      );
      return;
    }
    onCellClick?.(x, y);
  };

  const onGridPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!canManipulate || e.button !== 0) return;
    const cell = cellFromPoint(e.clientX, e.clientY);
    if (!cell) return;
    const grabbedHalf = livePreview ? halfAt(livePreview, cell.x, cell.y) : null;
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      dragging: false,
      fromPreview: grabbedHalf != null,
      grabbedHalf: grabbedHalf ?? 'left',
      cellX: cell.x,
      cellY: cell.y,
    };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* Synthetic or already-released pointers can skip capture. */
    }
  };

  const onGridPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const dist = Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY);
    if (!drag.dragging && dist < DRAG_THRESHOLD_PX) return;
    if (!drag.dragging) {
      drag.dragging = true;
      setDragging(true);
    }
    const cell = cellFromPoint(e.clientX, e.clientY);
    if (!cell) return;
    movePreviewTo(cell.x, cell.y, drag.grabbedHalf);
  };

  const endDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    dragRef.current = null;
    setDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (drag.dragging) return;
    const cell = cellFromPoint(e.clientX, e.clientY) ?? { x: drag.cellX, y: drag.cellY };
    if (drag.fromPreview) {
      onRotatePreview?.(cell.x, cell.y);
      return;
    }
    if (onPreviewChange) {
      onPreviewChange(placePreviewAt(livePreview, cell.x, cell.y));
      return;
    }
    onCellClick?.(cell.x, cell.y);
  };

  return (
    <section
      className={cn(
        'kd-kingdom',
        mini && 'kd-kingdom--mini',
        highlightMine && 'kd-kingdom--mine',
        className,
      )}
      data-kd-kingdom={playerId}
      data-kd-board={variant}
      aria-label={`อาณาจักรของ ${name} (สี${KINGDOMINO_COLOR_LABEL_TH[color]})`}
    >
      <div
        className={cn(
          'kd-kingdom__grid',
          canManipulate && 'kd-kingdom__grid--place',
          dragging && 'kd-kingdom__grid--dragging',
        )}
        style={{
          gridTemplateColumns: `repeat(${viewSize}, 1fr)`,
          gap: `${layout.gap}%`,
          padding: `${layout.pad}%`,
        }}
        onPointerDown={mini ? undefined : onGridPointerDown}
        onPointerMove={mini ? undefined : onGridPointerMove}
        onPointerUp={mini ? undefined : endDrag}
        onPointerCancel={mini ? undefined : endDrag}
      >
        {cells.map(({ x, y }) => {
          const key = coordKey(x, y);
          const cell = kingdom.cells[key];
          const previewHere = previewCells?.find((p) => p.x === x && p.y === y);
          const legal = interactive && legalAnchors.has(key);
          const overlap = Boolean(previewHere && cell);
          const held =
            cell?.dominoNumber != null && Boolean(hiddenDominoes?.has(cell.dominoNumber));
          let content: ReactNode = null;
          if (cell?.kind === 'castle') {
            content = (
              <div className="kd-cell__stack">
                <Img
                  src={kingdominoStartUrl(color)}
                  stub={KINGDOMINO_STUBS.start}
                  alt=""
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
                alt={mini ? '' : cell.kind}
                className={cn('kd-cell__img', held && 'kd-cell__img--held')}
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

          if (mini) {
            return (
              <span key={key} className="kd-cell kd-cell--static" data-filled={cell != null}>
                {content}
              </span>
            );
          }

          return (
            <button
              key={key}
              type="button"
              data-kd-x={x}
              data-kd-y={y}
              data-kd-domino={cell?.dominoNumber}
              data-filled={cell != null}
              className={cn(
                'kd-cell',
                legal && 'kd-cell--legal',
                previewHere && 'kd-cell--preview',
                previewHere && previewInvalid && 'kd-cell--preview-invalid',
                overlap && 'kd-cell--overlap',
                !interactive && 'kd-cell--static',
              )}
              disabled={!interactive}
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
