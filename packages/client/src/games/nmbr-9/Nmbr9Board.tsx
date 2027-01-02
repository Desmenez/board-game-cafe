import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { Maximize, Minus, Plus } from 'lucide-react';
import {
  cellsForPlacement,
  maskBounds,
  maskForRotation,
  type Nmbr9Number,
  type Nmbr9PlacedTile,
  type Nmbr9Rotation,
} from 'shared';
import { cn } from '../../utils/cn';
import { nmbr9TileUrl } from './art';

const CELL = 40;
const PAD = 4;
const VIEW_PAD = 16;
/** Screen px around the tile that still grab it, so a near miss does not move the board. */
const GRAB_SLOP_MOUSE = 12;
const GRAB_SLOP_TOUCH = 24;
/** Screen px the pointer must travel before a press becomes a drag. */
const DRAG_THRESHOLD_MOUSE = 5;
const DRAG_THRESHOLD_TOUCH = 10;

const MIN_ZOOM = 0.35;
const MAX_ZOOM = 2.2;
const ZOOM_STEP = 1.25;

/** Screen position of cell (0, 0) inside the viewport, plus the zoom. */
type View = { x: number; y: number; zoom: number };

export type Nmbr9Ghost = {
  number: Nmbr9Number;
  rotation: Nmbr9Rotation;
  x: number;
  y: number;
  level: number;
  valid: boolean;
};

type Props = {
  tiles: Nmbr9PlacedTile[];
  ghost: Nmbr9Ghost | null;
  interactive: boolean;
  focusLevel: number | null;
  onMoveGhost: (x: number, y: number) => void;
  className?: string;
};

function tileShadow(level: number): string {
  const y = 2 + level * 2;
  const blur = 4 + level * 3;
  return `drop-shadow(0 ${y}px ${blur}px color-mix(in srgb, var(--color-shadow) ${28 + Math.min(level, 4) * 8}%, transparent))`;
}

function TileSprite({
  tile,
  dimmed,
  ghost,
  valid,
}: {
  tile: Pick<Nmbr9PlacedTile, 'number' | 'rotation' | 'x' | 'y' | 'level'> & { id?: string };
  dimmed?: boolean;
  ghost?: boolean;
  valid?: boolean;
}) {
  const upright = maskForRotation(tile.number, 0);
  const uRows = upright.length;
  const uCols = upright[0]?.length ?? 0;
  const bounds = maskBounds(tile.number, tile.rotation);
  const occupied = cellsForPlacement(tile.number, tile.rotation, 0, 0);
  const badgeCell =
    occupied.length === 0
      ? { x: 0, y: 0 }
      : occupied.reduce((best, c) => (c.y < best.y || (c.y === best.y && c.x > best.x) ? c : best));

  return (
    <div
      className={cn(
        'n9-tile',
        ghost && 'n9-tile--ghost',
        ghost && valid && 'n9-tile--ok',
        ghost && !valid && 'n9-tile--bad',
        dimmed && 'n9-tile--dim',
      )}
      style={{
        left: tile.x * CELL,
        top: tile.y * CELL,
        width: bounds.cols * CELL,
        height: bounds.rows * CELL,
        zIndex: ghost ? 100 + tile.level : 10 + tile.level,
        filter: ghost ? undefined : tileShadow(tile.level),
      }}
      data-level={tile.level}
    >
      <img
        className="n9-tile__img"
        src={nmbr9TileUrl(tile.number)}
        alt=""
        draggable={false}
        style={{
          width: uCols * CELL,
          height: uRows * CELL,
          transform: `translate(-50%, -50%) rotate(${tile.rotation}deg)`,
        }}
      />
      {!ghost ? (
        <span
          className="n9-tile__level"
          style={{
            left: badgeCell.x * CELL + 3,
            top: badgeCell.y * CELL + 3,
          }}
        >
          L{tile.level}
        </span>
      ) : null}
      {ghost
        ? occupied.map((c) => (
            <span
              key={`${c.x},${c.y}`}
              className={cn('n9-tile__cell', valid ? 'n9-tile__cell--ok' : 'n9-tile__cell--bad')}
              style={{ left: c.x * CELL, top: c.y * CELL, width: CELL, height: CELL }}
            />
          ))
        : null}
    </div>
  );
}

function boardExtent(tiles: Nmbr9PlacedTile[], ghost: Nmbr9Ghost | null) {
  let minX = 0;
  let maxX = 6;
  let minY = 0;
  let maxY = 6;
  const consider = (cells: { x: number; y: number }[]) => {
    for (const c of cells) {
      minX = Math.min(minX, c.x);
      maxX = Math.max(maxX, c.x);
      minY = Math.min(minY, c.y);
      maxY = Math.max(maxY, c.y);
    }
  };
  for (const t of tiles) {
    consider(cellsForPlacement(t.number, t.rotation, t.x, t.y));
  }
  if (ghost) {
    consider(cellsForPlacement(ghost.number, ghost.rotation, ghost.x, ghost.y));
  }
  return {
    minX: minX - PAD,
    minY: minY - PAD,
    cols: maxX - minX + 1 + PAD * 2,
    rows: maxY - minY + 1 + PAD * 2,
  };
}

/** Zoom around a point of the viewport, so whatever is under it stays there. */
function zoomAround(view: View, px: number, py: number, factor: number): View {
  const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, view.zoom * factor));
  const k = zoom / view.zoom;
  return { x: px - (px - view.x) * k, y: py - (py - view.y) * k, zoom };
}

function panToKeepGhostVisible(
  view: View,
  viewport: { w: number; h: number },
  ghost: Nmbr9Ghost,
): View {
  const bounds = maskBounds(ghost.number, ghost.rotation);
  const cell = CELL * view.zoom;
  const left = ghost.x * cell + view.x;
  const top = ghost.y * cell + view.y;
  const right = left + bounds.cols * cell;
  const bottom = top + bounds.rows * cell;
  let { x, y } = view;
  if (right > viewport.w - VIEW_PAD) x -= right - (viewport.w - VIEW_PAD);
  if (bottom > viewport.h - VIEW_PAD) y -= bottom - (viewport.h - VIEW_PAD);
  if (left < VIEW_PAD) x += VIEW_PAD - left;
  if (top < VIEW_PAD) y += VIEW_PAD - top;
  return x === view.x && y === view.y ? view : { ...view, x, y };
}

export function Nmbr9Board({
  tiles,
  ghost,
  interactive,
  focusLevel,
  onMoveGhost,
  className,
}: Props) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>({ x: 0, y: 0, zoom: 1 });
  const userAdjustedRef = useRef(false);
  const latestRef = useRef({ tiles, ghost });
  latestRef.current = { tiles, ghost };

  const dragRef = useRef<{
    mode: 'pan' | 'ghost';
    pointerId: number;
    startX: number;
    startY: number;
    originPanX: number;
    originPanY: number;
    ghostX: number;
    ghostY: number;
    /** The press landed on the tile itself, not just in the margin around it. */
    onTile: boolean;
    threshold: number;
    moved: boolean;
  } | null>(null);

  /** Every finger on the board, by pointer id. */
  const pointersRef = useRef(new Map<number, { x: number; y: number }>());
  const pinchRef = useRef<{
    ids: [number, number];
    distance: number;
    midX: number;
    midY: number;
    view: View;
  } | null>(null);

  const keepGhostVisible = useCallback(() => {
    const el = viewportRef.current;
    const current = latestRef.current.ghost;
    if (!el || !current || el.clientWidth < 8 || el.clientHeight < 8) return;
    const viewport = { w: el.clientWidth, h: el.clientHeight };
    setView((v) => panToKeepGhostVisible(v, viewport, current));
  }, []);

  /* Fit the board when its placed tiles or the viewport change. Moving the tile in hand
   * must never refit: the board would slide away under the pointer. */
  const fit = useCallback(() => {
    const el = viewportRef.current;
    if (!el) return;
    const { clientWidth: w, clientHeight: h } = el;
    if (w < 8 || h < 8 || dragRef.current || pinchRef.current) return;
    if (userAdjustedRef.current) {
      keepGhostVisible();
      return;
    }
    const extent = boardExtent(latestRef.current.tiles, latestRef.current.ghost);
    const worldW = extent.cols * CELL;
    const worldH = extent.rows * CELL;
    const zoom = Math.min(1.15, Math.max(0.45, Math.min(w / worldW, h / worldH) * 0.92));
    setView({
      x: (w - worldW * zoom) / 2 - extent.minX * CELL * zoom,
      y: (h - worldH * zoom) / 2 - extent.minY * CELL * zoom,
      zoom,
    });
  }, [keepGhostVisible]);

  const tilesKey = tiles.map((t) => t.id).join(',');
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [tilesKey, fit]);

  /* A tap or a rotation may put the tile past the edge; a drag is settled on release. */
  const ghostKey = ghost ? `${ghost.number}:${ghost.rotation}:${ghost.x}:${ghost.y}` : '';
  useEffect(() => {
    if (!dragRef.current) keepGhostVisible();
  }, [ghostKey, keepGhostVisible]);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (dragRef.current || pinchRef.current) return;
      userAdjustedRef.current = true;
      const rect = el.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      setView((v) => zoomAround(v, px, py, e.deltaY < 0 ? 1.08 : 0.92));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const zoomBy = (factor: number) => {
    const el = viewportRef.current;
    if (!el) return;
    userAdjustedRef.current = true;
    setView((v) => zoomAround(v, el.clientWidth / 2, el.clientHeight / 2, factor));
  };

  const resetView = () => {
    userAdjustedRef.current = false;
    fit();
  };

  /** Distance between two fingers and the point halfway, in viewport px. */
  const readPinch = ([a, b]: [number, number]) => {
    const p = pointersRef.current.get(a);
    const q = pointersRef.current.get(b);
    const rect = viewportRef.current?.getBoundingClientRect();
    if (!p || !q || !rect) return null;
    return {
      distance: Math.max(1, Math.hypot(p.x - q.x, p.y - q.y)),
      midX: (p.x + q.x) / 2 - rect.left,
      midY: (p.y + q.y) / 2 - rect.top,
    };
  };

  /** Pointer position in cells (fractional). */
  const toBoard = (clientX: number, clientY: number) => {
    const rect = viewportRef.current?.getBoundingClientRect();
    return {
      x: (clientX - (rect?.left ?? 0) - view.x) / (CELL * view.zoom),
      y: (clientY - (rect?.top ?? 0) - view.y) / (CELL * view.zoom),
    };
  };

  const hitsGhost = (at: { x: number; y: number }, slopPx: number) => {
    if (!ghost) return false;
    const bounds = maskBounds(ghost.number, ghost.rotation);
    const slop = slopPx / (CELL * view.zoom);
    return (
      at.x >= ghost.x - slop &&
      at.x <= ghost.x + bounds.cols + slop &&
      at.y >= ghost.y - slop &&
      at.y <= ghost.y + bounds.rows + slop
    );
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const first = dragRef.current;
    if (pinchRef.current) return;
    if (first) {
      // A second finger zooms, unless the first is already carrying the tile.
      if (first.mode === 'ghost' && first.moved) return;
      const ids: [number, number] = [first.pointerId, e.pointerId];
      const pinch = readPinch(ids);
      if (!pinch) return;
      dragRef.current = null;
      userAdjustedRef.current = true;
      pinchRef.current = { ids, ...pinch, view };
      return;
    }
    // A finger left over from a pinch is still down: wait until all are lifted.
    if (pointersRef.current.size > 1) return;
    const mouse = e.pointerType === 'mouse';
    const at = toBoard(e.clientX, e.clientY);
    const grabs = interactive && hitsGhost(at, mouse ? GRAB_SLOP_MOUSE : GRAB_SLOP_TOUCH);
    dragRef.current = {
      mode: grabs ? 'ghost' : 'pan',
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originPanX: view.x,
      originPanY: view.y,
      ghostX: ghost?.x ?? 0,
      ghostY: ghost?.y ?? 0,
      onTile: hitsGhost(at, 0),
      threshold: mouse ? DRAG_THRESHOLD_MOUSE : DRAG_THRESHOLD_TOUCH,
      moved: false,
    };
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (pointersRef.current.has(e.pointerId)) {
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }
    const pinch = pinchRef.current;
    if (pinch) {
      const now = readPinch(pinch.ids);
      if (!now) return;
      const zoomed = zoomAround(pinch.view, pinch.midX, pinch.midY, now.distance / pinch.distance);
      setView({
        ...zoomed,
        x: zoomed.x + now.midX - pinch.midX,
        y: zoomed.y + now.midY - pinch.midY,
      });
      return;
    }
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (!d.moved && Math.hypot(dx, dy) < d.threshold) return;
    d.moved = true;
    if (d.mode === 'pan') {
      userAdjustedRef.current = true;
      setView((v) => ({ ...v, x: d.originPanX + dx, y: d.originPanY + dy }));
      return;
    }
    if (!ghost || !interactive) return;
    const cell = CELL * view.zoom;
    const x = d.ghostX + Math.round(dx / cell);
    const y = d.ghostY + Math.round(dy / cell);
    if (x !== ghost.x || y !== ghost.y) onMoveGhost(x, y);
  };

  const endDrag = (e: ReactPointerEvent<HTMLDivElement>, cancelled: boolean) => {
    pointersRef.current.delete(e.pointerId);
    if (pinchRef.current?.ids.includes(e.pointerId)) {
      pinchRef.current = null;
      return;
    }
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    dragRef.current = null;
    if (d.mode === 'ghost' && d.moved) {
      keepGhostVisible();
      return;
    }
    if (cancelled || d.moved || d.onTile || !ghost || !interactive) return;
    // Tap on the board: centre the tile on that cell, so it lands under the finger.
    const at = toBoard(e.clientX, e.clientY);
    const bounds = maskBounds(ghost.number, ghost.rotation);
    onMoveGhost(
      Math.floor(at.x) - Math.floor((bounds.cols - 1) / 2),
      Math.floor(at.y) - Math.floor((bounds.rows - 1) / 2),
    );
  };

  const visibleTiles = focusLevel == null ? tiles : tiles.filter((t) => t.level <= focusLevel);

  return (
    <div className="n9-board-frame">
      <div
        ref={viewportRef}
        className={cn('n9-board', className)}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(e) => endDrag(e, false)}
        onPointerCancel={(e) => endDrag(e, true)}
      >
        <div
          className="n9-board__grid"
          style={{
            backgroundSize: `${CELL * view.zoom}px ${CELL * view.zoom}px`,
            backgroundPosition: `${view.x}px ${view.y}px`,
          }}
        />
        <div
          className="n9-board__world"
          style={
            {
              '--n9-grab-slop': `${GRAB_SLOP_MOUSE / view.zoom}px`,
              transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})`,
            } as CSSProperties
          }
        >
          {visibleTiles
            .slice()
            .sort((a, b) => a.level - b.level)
            .map((t) => (
              <TileSprite key={t.id} tile={t} dimmed={focusLevel != null && t.level < focusLevel} />
            ))}
          {ghost ? <TileSprite tile={ghost} ghost valid={ghost.valid} /> : null}
        </div>
      </div>
      <div className="n9-zoom" role="group" aria-label="ซูมกระดาน">
        <button
          type="button"
          className="n9-zoom__btn"
          aria-label="ซูมเข้า"
          disabled={view.zoom >= MAX_ZOOM}
          onClick={() => zoomBy(ZOOM_STEP)}
        >
          <Plus size={20} aria-hidden />
        </button>
        <button
          type="button"
          className="n9-zoom__btn"
          aria-label="ซูมออก"
          disabled={view.zoom <= MIN_ZOOM}
          onClick={() => zoomBy(1 / ZOOM_STEP)}
        >
          <Minus size={20} aria-hidden />
        </button>
        <button
          type="button"
          className="n9-zoom__btn"
          aria-label="จัดกระดานให้พอดีจอ"
          onClick={resetView}
        >
          <Maximize size={18} aria-hidden />
        </button>
      </div>
    </div>
  );
}
