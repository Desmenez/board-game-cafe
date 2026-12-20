export const RAIL_INSET = 14;
export const RAIL_DOCK_STORAGE_KEY = 'player-status.dock';
export const RAIL_DRAG_THRESHOLD_PX = 8;

export type RailEdge = 'left' | 'right' | 'top' | 'bottom';

export type RailDock = {
  edge: RailEdge;
  /** Position along the edge, 0 at the start and 1 at the end. */
  t: number;
};

export type RailSize = {
  width: number;
  height: number;
};

export type RailViewport = {
  width: number;
  height: number;
};

export const DEFAULT_RAIL_DOCK: RailDock = { edge: 'right', t: 0.5 };

const EDGES: RailEdge[] = ['left', 'right', 'top', 'bottom'];

export function isRailEdge(value: unknown): value is RailEdge {
  return typeof value === 'string' && EDGES.includes(value as RailEdge);
}

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function readRailDock(key = RAIL_DOCK_STORAGE_KEY): RailDock {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return DEFAULT_RAIL_DOCK;
    const parsed = JSON.parse(raw) as Partial<RailDock>;
    if (!isRailEdge(parsed.edge) || typeof parsed.t !== 'number' || !Number.isFinite(parsed.t)) {
      return DEFAULT_RAIL_DOCK;
    }
    return { edge: parsed.edge, t: clamp(parsed.t, 0, 1) };
  } catch {
    return DEFAULT_RAIL_DOCK;
  }
}

export function writeRailDock(dock: RailDock, key = RAIL_DOCK_STORAGE_KEY) {
  try {
    localStorage.setItem(key, JSON.stringify({ edge: dock.edge, t: clamp(dock.t, 0, 1) }));
  } catch {
    /* private mode */
  }
}

export function edgeDistance(edge: RailEdge, x: number, y: number, viewport: RailViewport) {
  if (edge === 'left') return x;
  if (edge === 'right') return viewport.width - x;
  if (edge === 'top') return y;
  return viewport.height - y;
}

export function nearestRailEdge(
  x: number,
  y: number,
  viewport: RailViewport,
  currentEdge?: RailEdge,
  hysteresis = 56,
): RailEdge {
  const nearest = EDGES.reduce((best, edge) =>
    edgeDistance(edge, x, y, viewport) < edgeDistance(best, x, y, viewport) ? edge : best,
  );
  if (!currentEdge || nearest === currentEdge) return nearest;
  const currentDistance = edgeDistance(currentEdge, x, y, viewport);
  const nearestDistance = edgeDistance(nearest, x, y, viewport);
  return currentDistance - nearestDistance < hysteresis ? currentEdge : nearest;
}

export function railTravel(
  edge: RailEdge,
  size: RailSize,
  viewport: RailViewport,
  inset = RAIL_INSET,
) {
  if (edge === 'left' || edge === 'right') {
    return Math.max(0, viewport.height - size.height - inset * 2);
  }
  return Math.max(0, viewport.width - size.width - inset * 2);
}

export function positionForDock(
  dock: RailDock,
  size: RailSize,
  viewport: RailViewport,
  inset = RAIL_INSET,
) {
  const maxLeft = Math.max(inset, viewport.width - size.width - inset);
  const maxTop = Math.max(inset, viewport.height - size.height - inset);
  const t = clamp(dock.t, 0, 1);

  if (dock.edge === 'left' || dock.edge === 'right') {
    return {
      left: dock.edge === 'left' ? inset : maxLeft,
      top: inset + railTravel(dock.edge, size, viewport, inset) * t,
    };
  }

  return {
    left: inset + railTravel(dock.edge, size, viewport, inset) * t,
    top: dock.edge === 'top' ? inset : maxTop,
  };
}

export function dockFromPointer(
  pointerX: number,
  pointerY: number,
  size: RailSize,
  viewport: RailViewport,
  inset = RAIL_INSET,
  currentEdge?: RailEdge,
): RailDock & { left: number; top: number } {
  const edge = nearestRailEdge(pointerX, pointerY, viewport, currentEdge);
  const travel = railTravel(edge, size, viewport, inset);
  const t =
    travel === 0
      ? 0.5
      : edge === 'left' || edge === 'right'
        ? clamp((pointerY - inset - size.height / 2) / travel, 0, 1)
        : clamp((pointerX - inset - size.width / 2) / travel, 0, 1);
  const dock = { edge, t };
  return { ...dock, ...positionForDock(dock, size, viewport, inset) };
}

export function nudgeDock(
  dock: RailDock,
  deltaPx: number,
  size: RailSize,
  viewport: RailViewport,
  inset = RAIL_INSET,
): RailDock {
  const travel = railTravel(dock.edge, size, viewport, inset);
  if (travel === 0) return dock;
  return { edge: dock.edge, t: clamp(dock.t + deltaPx / travel, 0, 1) };
}
