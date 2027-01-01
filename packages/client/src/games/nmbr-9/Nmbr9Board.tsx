import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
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

function panToKeepGhostVisible(
  pan: { x: number; y: number },
  zoom: number,
  viewport: { w: number; h: number },
  extent: { minX: number; minY: number },
  ghost: Nmbr9Ghost,
): { x: number; y: number } {
  const bounds = maskBounds(ghost.number, ghost.rotation);
  const left = (ghost.x - extent.minX) * CELL * zoom + pan.x;
  const top = (ghost.y - extent.minY) * CELL * zoom + pan.y;
  const right = left + bounds.cols * CELL * zoom;
  const bottom = top + bounds.rows * CELL * zoom;
  let x = pan.x;
  let y = pan.y;
  if (left < VIEW_PAD) x += VIEW_PAD - left;
  if (top < VIEW_PAD) y += VIEW_PAD - top;
  if (right > viewport.w - VIEW_PAD) x -= right - (viewport.w - VIEW_PAD);
  if (bottom > viewport.h - VIEW_PAD) y -= bottom - (viewport.h - VIEW_PAD);
  return { x, y };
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
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const userAdjustedRef = useRef(false);
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;

  const extentOriginRef = useRef<{ minX: number; minY: number } | null>(null);

  const dragRef = useRef<{
    mode: 'pan' | 'ghost';
    pointerId: number;
    startX: number;
    startY: number;
    originPanX: number;
    originPanY: number;
    ghostX: number;
    ghostY: number;
  } | null>(null);

  const extent = boardExtent(tiles, ghost);
  const { minX, minY, cols, rows } = extent;
  const worldW = cols * CELL;
  const worldH = rows * CELL;

  const ghostKey = ghost
    ? `${ghost.number}:${ghost.rotation}:${ghost.x}:${ghost.y}:${ghost.level}`
    : '';

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const applyView = () => {
      const { clientWidth: w, clientHeight: h } = el;
      if (w < 8 || h < 8) return;

      const prevOrigin = extentOriginRef.current;
      const dMinX = prevOrigin == null ? 0 : minX - prevOrigin.minX;
      const dMinY = prevOrigin == null ? 0 : minY - prevOrigin.minY;
      extentOriginRef.current = { minX, minY };

      if (!userAdjustedRef.current) {
        const z = Math.min(1.15, Math.max(0.45, Math.min(w / worldW, h / worldH) * 0.92));
        setZoom(z);
        setPan({
          x: (w - worldW * z) / 2,
          y: (h - worldH * z) / 2,
        });
        return;
      }

      const z = zoomRef.current;
      setPan((prev) => {
        // Layer uses translate(-minX * CELL); when minX/minY move, compensate pan
        // so already-placed tiles stay put on screen.
        let next = {
          x: prev.x + dMinX * CELL * z,
          y: prev.y + dMinY * CELL * z,
        };
        if (ghost) {
          next = panToKeepGhostVisible(next, z, { w, h }, { minX, minY }, ghost);
        }
        return next.x === prev.x && next.y === prev.y ? prev : next;
      });
    };

    applyView();
    const ro = new ResizeObserver(applyView);
    ro.observe(el);
    return () => ro.disconnect();
  }, [worldW, worldH, tiles.length, ghostKey, minX, minY, ghost]);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      userAdjustedRef.current = true;
      setZoom((z) => Math.min(2.2, Math.max(0.35, z * (e.deltaY < 0 ? 1.08 : 0.92))));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const markAdjusted = () => {
    userAdjustedRef.current = true;
  };

  const toCell = (clientX: number, clientY: number) => {
    const el = viewportRef.current;
    if (!el) return { x: 0, y: 0 };
    const rect = el.getBoundingClientRect();
    const lx = (clientX - rect.left - pan.x) / zoom;
    const ly = (clientY - rect.top - pan.y) / zoom;
    const gx = Math.floor(lx / CELL) + minX;
    const gy = Math.floor(ly / CELL) + minY;
    return { x: gx, y: gy };
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    const onGhost = Boolean(target.closest('.n9-tile--ghost'));
    dragRef.current = {
      mode: interactive && onGhost && ghost ? 'ghost' : 'pan',
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originPanX: pan.x,
      originPanY: pan.y,
      ghostX: ghost?.x ?? 0,
      ghostY: ghost?.y ?? 0,
    };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (d.mode === 'pan') {
      if (Math.hypot(dx, dy) > 2) markAdjusted();
      setPan({ x: d.originPanX + dx, y: d.originPanY + dy });
      return;
    }
    if (!ghost) return;
    const cellDx = Math.round(dx / (CELL * zoom));
    const cellDy = Math.round(dy / (CELL * zoom));
    onMoveGhost(d.ghostX + cellDx, d.ghostY + cellDy);
  };

  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const moved = Math.hypot(e.clientX - d.startX, e.clientY - d.startY);
    dragRef.current = null;
    if (d.mode === 'pan' && moved < 8 && ghost && interactive) {
      const cell = toCell(e.clientX, e.clientY);
      onMoveGhost(cell.x, cell.y);
    }
  };

  const visibleTiles = focusLevel == null ? tiles : tiles.filter((t) => t.level <= focusLevel);

  return (
    <div
      ref={viewportRef}
      className={cn('n9-board', className)}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      <div
        className="n9-board__world"
        style={{
          width: worldW,
          height: worldH,
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
        }}
      >
        <div
          className="n9-board__grid"
          style={{
            backgroundSize: `${CELL}px ${CELL}px`,
            backgroundPosition: `${-minX * CELL}px ${-minY * CELL}px`,
          }}
        />
        <div
          className="n9-board__layer"
          style={{ transform: `translate(${-minX * CELL}px, ${-minY * CELL}px)` }}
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
    </div>
  );
}
