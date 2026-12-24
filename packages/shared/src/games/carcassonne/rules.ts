import {
  CARCASSONNE_EDGE_DIRS,
  CARCASSONNE_TILE_BY_LETTER,
  oppositeEdge,
  rotateCarcassonneEdge,
  rotateCarcassonneEdges,
  type CarcassonneEdgeKind,
  type CarcassonneRotation,
  type CarcassonneTileLetter,
  type CarcassonneTileTypeDef,
} from './tiles.js';
import type {
  CarcassonneBoardTileView,
  CarcassonneFeatureKind,
  CarcassonneLegalMeepleSlot,
  CarcassonneLegalTilePlacement,
  CarcassonneMeeple,
  CarcassonnePlacedTile,
  CarcassonneScoreEvent,
  CarcassonneSegmentId,
  CarcassonneState,
} from './types.js';

export function carcassonneCellKey(x: number, y: number): string {
  return `${x},${y}`;
}

export function parseCarcassonneCellKey(key: string): { x: number; y: number } {
  const [xs, ys] = key.split(',');
  return { x: Number(xs), y: Number(ys) };
}

export function getTileDef(letter: CarcassonneTileLetter): CarcassonneTileTypeDef {
  return CARCASSONNE_TILE_BY_LETTER[letter];
}

export function edgesOf(
  letter: CarcassonneTileLetter,
  rotation: CarcassonneRotation,
): [CarcassonneEdgeKind, CarcassonneEdgeKind, CarcassonneEdgeKind, CarcassonneEdgeKind] {
  return rotateCarcassonneEdges(getTileDef(letter).edges, rotation);
}

function tileAt(state: CarcassonneState, x: number, y: number): CarcassonnePlacedTile | null {
  return state.board[carcassonneCellKey(x, y)] ?? null;
}

/** Map an unrotated feature edge index to the rotated board edge. */
export function mapFeatureEdges(edges: readonly number[], rotation: CarcassonneRotation): number[] {
  return edges.map((e) => rotateCarcassonneEdge(e, rotation));
}

export function segmentId(
  tileId: string,
  kind: Exclude<CarcassonneFeatureKind, 'cloister'>,
  index: number,
): CarcassonneSegmentId {
  return `${tileId}:${kind}:${index}`;
}

export function cloisterSegmentId(tileId: string): CarcassonneSegmentId {
  return `${tileId}:cloister:0`;
}

/** Neighbor edge matching: kinds must equal. Corners never connect. */
export function carcassonneEdgesMatch(a: CarcassonneEdgeKind, b: CarcassonneEdgeKind): boolean {
  return a === b;
}

export function canPlaceTileAt(
  state: CarcassonneState,
  letter: CarcassonneTileLetter,
  x: number,
  y: number,
  rotation: CarcassonneRotation,
): boolean {
  const key = carcassonneCellKey(x, y);
  if (state.board[key]) return false;

  const edges = edgesOf(letter, rotation);
  let adjacent = 0;
  for (let dir = 0; dir < 4; dir += 1) {
    const nx = x + CARCASSONNE_EDGE_DIRS[dir]!.dx;
    const ny = y + CARCASSONNE_EDGE_DIRS[dir]!.dy;
    const neighbor = tileAt(state, nx, ny);
    if (!neighbor) continue;
    adjacent += 1;
    const nEdges = edgesOf(neighbor.letter, neighbor.rotation);
    const nEdge = oppositeEdge(dir);
    if (!carcassonneEdgesMatch(edges[dir]!, nEdges[nEdge]!)) return false;
  }
  // Must touch at least one existing tile (start tile already on board).
  return adjacent > 0;
}

export function listLegalTilePlacements(
  state: CarcassonneState,
  letter: CarcassonneTileLetter,
): CarcassonneLegalTilePlacement[] {
  const occupied = Object.values(state.board);
  if (occupied.length === 0) {
    return [{ x: 0, y: 0, rotation: 0 }];
  }
  const candidates = new Set<string>();
  for (const t of occupied) {
    for (const d of CARCASSONNE_EDGE_DIRS) {
      const x = t.x + d.dx;
      const y = t.y + d.dy;
      const k = carcassonneCellKey(x, y);
      if (!state.board[k]) candidates.add(k);
    }
  }
  const out: CarcassonneLegalTilePlacement[] = [];
  for (const k of candidates) {
    const { x, y } = parseCarcassonneCellKey(k);
    for (const rotation of [0, 1, 2, 3] as CarcassonneRotation[]) {
      if (canPlaceTileAt(state, letter, x, y, rotation)) {
        out.push({ x, y, rotation });
      }
    }
  }
  return out;
}

export function tileHasAnyLegalPlacement(
  state: CarcassonneState,
  letter: CarcassonneTileLetter,
): boolean {
  return listLegalTilePlacements(state, letter).length > 0;
}

// ——— Feature graph helpers ———

interface CityNode {
  tileId: string;
  index: number;
  edges: number[]; // rotated board edges
  pennant: boolean;
  x: number;
  y: number;
}

interface RoadNode {
  tileId: string;
  index: number;
  edges: number[];
  x: number;
  y: number;
}

interface FieldNode {
  tileId: string;
  index: number;
  contacts: Array<{ edge: number; side: 0 | 1 }>;
  cityIndices: number[];
  x: number;
  y: number;
}

function cityNodesOnTile(tile: CarcassonnePlacedTile): CityNode[] {
  const def = getTileDef(tile.letter);
  return def.cities.map((c, index) => ({
    tileId: tile.id,
    index,
    edges: mapFeatureEdges(c.edges, tile.rotation),
    pennant: c.pennant,
    x: tile.x,
    y: tile.y,
  }));
}

function roadNodesOnTile(tile: CarcassonnePlacedTile): RoadNode[] {
  const def = getTileDef(tile.letter);
  return def.roads.map((r, index) => ({
    tileId: tile.id,
    index,
    edges: mapFeatureEdges(r.edges, tile.rotation),
    x: tile.x,
    y: tile.y,
  }));
}

function fieldNodesOnTile(tile: CarcassonnePlacedTile): FieldNode[] {
  const def = getTileDef(tile.letter);
  return def.fields.map((f, index) => ({
    tileId: tile.id,
    index,
    contacts: f.contacts.map((c) => ({
      edge: rotateCarcassonneEdge(c.edge, tile.rotation),
      side: c.side,
    })),
    cityIndices: [...f.cities],
    x: tile.x,
    y: tile.y,
  }));
}

function cityNodeAtEdge(
  state: CarcassonneState,
  x: number,
  y: number,
  edge: number,
): CityNode | null {
  const tile = tileAt(state, x, y);
  if (!tile) return null;
  for (const node of cityNodesOnTile(tile)) {
    if (node.edges.includes(edge)) return node;
  }
  return null;
}

function roadNodeAtEdge(
  state: CarcassonneState,
  x: number,
  y: number,
  edge: number,
): RoadNode | null {
  const tile = tileAt(state, x, y);
  if (!tile) return null;
  for (const node of roadNodesOnTile(tile)) {
    if (node.edges.includes(edge)) return node;
  }
  return null;
}

function fieldNodeAtContact(
  state: CarcassonneState,
  x: number,
  y: number,
  edge: number,
  side: 0 | 1,
): FieldNode | null {
  const tile = tileAt(state, x, y);
  if (!tile) return null;
  for (const node of fieldNodesOnTile(tile)) {
    if (node.contacts.some((c) => c.edge === edge && c.side === side)) return node;
  }
  return null;
}

export interface ConnectedCity {
  nodes: CityNode[];
  openEdges: number;
  pennants: number;
  tileIds: string[];
}

export function collectConnectedCity(
  state: CarcassonneState,
  startTileId: string,
  cityIndex: number,
): ConnectedCity {
  const startTile = Object.values(state.board).find((t) => t.id === startTileId);
  if (!startTile) return { nodes: [], openEdges: 0, pennants: 0, tileIds: [] };
  const startNodes = cityNodesOnTile(startTile);
  const start = startNodes[cityIndex];
  if (!start) return { nodes: [], openEdges: 0, pennants: 0, tileIds: [] };

  const visited = new Set<string>();
  const nodes: CityNode[] = [];
  const queue: CityNode[] = [start];
  visited.add(`${start.tileId}:${start.index}`);

  while (queue.length) {
    const node = queue.shift()!;
    nodes.push(node);
    for (const edge of node.edges) {
      const nx = node.x + CARCASSONNE_EDGE_DIRS[edge]!.dx;
      const ny = node.y + CARCASSONNE_EDGE_DIRS[edge]!.dy;
      const neighbor = cityNodeAtEdge(state, nx, ny, oppositeEdge(edge));
      if (!neighbor) continue;
      const key = `${neighbor.tileId}:${neighbor.index}`;
      if (visited.has(key)) continue;
      visited.add(key);
      queue.push(neighbor);
    }
  }

  let openEdges = 0;
  let pennants = 0;
  const tileIds = new Set<string>();
  for (const node of nodes) {
    tileIds.add(node.tileId);
    if (node.pennant) pennants += 1;
    for (const edge of node.edges) {
      const nx = node.x + CARCASSONNE_EDGE_DIRS[edge]!.dx;
      const ny = node.y + CARCASSONNE_EDGE_DIRS[edge]!.dy;
      if (!cityNodeAtEdge(state, nx, ny, oppositeEdge(edge))) openEdges += 1;
    }
  }

  return {
    nodes,
    openEdges,
    pennants,
    tileIds: [...tileIds],
  };
}

export interface ConnectedRoad {
  nodes: RoadNode[];
  openEnds: number;
  tileIds: string[];
  isLoop: boolean;
}

export function collectConnectedRoad(
  state: CarcassonneState,
  startTileId: string,
  roadIndex: number,
): ConnectedRoad {
  const startTile = Object.values(state.board).find((t) => t.id === startTileId);
  if (!startTile) return { nodes: [], openEnds: 0, tileIds: [], isLoop: false };
  const start = roadNodesOnTile(startTile)[roadIndex];
  if (!start) return { nodes: [], openEnds: 0, tileIds: [], isLoop: false };

  const visited = new Set<string>();
  const nodes: RoadNode[] = [];
  const queue: RoadNode[] = [start];
  visited.add(`${start.tileId}:${start.index}`);

  while (queue.length) {
    const node = queue.shift()!;
    nodes.push(node);
    for (const edge of node.edges) {
      const nx = node.x + CARCASSONNE_EDGE_DIRS[edge]!.dx;
      const ny = node.y + CARCASSONNE_EDGE_DIRS[edge]!.dy;
      const neighbor = roadNodeAtEdge(state, nx, ny, oppositeEdge(edge));
      if (!neighbor) continue;
      const key = `${neighbor.tileId}:${neighbor.index}`;
      if (visited.has(key)) continue;
      visited.add(key);
      queue.push(neighbor);
    }
  }

  let openEnds = 0;
  const tileIds = new Set<string>();
  for (const node of nodes) {
    tileIds.add(node.tileId);
    for (const edge of node.edges) {
      const nx = node.x + CARCASSONNE_EDGE_DIRS[edge]!.dx;
      const ny = node.y + CARCASSONNE_EDGE_DIRS[edge]!.dy;
      if (!roadNodeAtEdge(state, nx, ny, oppositeEdge(edge))) openEnds += 1;
    }
  }

  // A road with 0 open ends is complete (loop or closed at both ends via junctions/cities).
  // Junctions / city / cloister ends: a single-edge road arm has openEnds=0 when neighbor exists
  // OR when the edge abuts a non-road (city/field/cloister terminator) — neighbor road missing
  // means the end is closed if the neighbor tile exists with non-road edge, OR open if empty.
  // Recompute open ends properly:
  openEnds = 0;
  for (const node of nodes) {
    for (const edge of node.edges) {
      const nx = node.x + CARCASSONNE_EDGE_DIRS[edge]!.dx;
      const ny = node.y + CARCASSONNE_EDGE_DIRS[edge]!.dy;
      const neighborTile = tileAt(state, nx, ny);
      if (!neighborTile) {
        openEnds += 1;
        continue;
      }
      const nEdges = edgesOf(neighborTile.letter, neighborTile.rotation);
      const opp = oppositeEdge(edge);
      if (nEdges[opp] === 'R') {
        // Connected into neighbor road graph — already traversed if same component.
        // If neighbor has road but we didn't visit, still connected through collect.
        // Open only if somehow not linked — treat as closed when road present.
        continue;
      }
      // Neighbor edge is city/field → road ends (closed).
    }
  }

  const isLoop = openEnds === 0 && nodes.some((n) => n.edges.length >= 2);
  return { nodes, openEnds, tileIds: [...tileIds], isLoop };
}

export function isRoadComplete(road: ConnectedRoad): boolean {
  return road.openEnds === 0;
}

export function isCityComplete(city: ConnectedCity): boolean {
  return city.openEdges === 0 && city.nodes.length > 0;
}

export function cloisterSurroundCount(
  state: CarcassonneState,
  tile: CarcassonnePlacedTile,
): number {
  let n = 0;
  for (let dy = -1; dy <= 1; dy += 1) {
    for (let dx = -1; dx <= 1; dx += 1) {
      if (dx === 0 && dy === 0) continue;
      if (tileAt(state, tile.x + dx, tile.y + dy)) n += 1;
    }
  }
  return n;
}

export function isCloisterComplete(state: CarcassonneState, tile: CarcassonnePlacedTile): boolean {
  const def = getTileDef(tile.letter);
  if (!def.cloister) return false;
  return cloisterSurroundCount(state, tile) === 8;
}

export interface ConnectedField {
  nodes: FieldNode[];
  tileIds: string[];
  /** City segment keys "tileId:index" that touch this field (may be incomplete). */
  adjacentCityKeys: string[];
}

export function collectConnectedField(
  state: CarcassonneState,
  startTileId: string,
  fieldIndex: number,
): ConnectedField {
  const startTile = Object.values(state.board).find((t) => t.id === startTileId);
  if (!startTile) return { nodes: [], tileIds: [], adjacentCityKeys: [] };
  const start = fieldNodesOnTile(startTile)[fieldIndex];
  if (!start) return { nodes: [], tileIds: [], adjacentCityKeys: [] };

  const visited = new Set<string>();
  const nodes: FieldNode[] = [];
  const queue: FieldNode[] = [start];
  visited.add(`${start.tileId}:${start.index}`);

  while (queue.length) {
    const node = queue.shift()!;
    nodes.push(node);
    for (const contact of node.contacts) {
      const nx = node.x + CARCASSONNE_EDGE_DIRS[contact.edge]!.dx;
      const ny = node.y + CARCASSONNE_EDGE_DIRS[contact.edge]!.dy;
      const neighborTile = tileAt(state, nx, ny);
      if (!neighborTile) continue;
      const nEdges = edgesOf(neighborTile.letter, neighborTile.rotation);
      const opp = oppositeEdge(contact.edge);
      // Fields connect only across field or road edges (road edges have field sides).
      if (nEdges[opp] === 'C') continue;
      // Facing-out sides mirror: side s ↔ 1-s
      const neighborSide = (1 - contact.side) as 0 | 1;
      const neighbor = fieldNodeAtContact(state, nx, ny, opp, neighborSide);
      if (!neighbor) continue;
      const key = `${neighbor.tileId}:${neighbor.index}`;
      if (visited.has(key)) continue;
      visited.add(key);
      queue.push(neighbor);
    }
  }

  const tileIds = new Set<string>();
  const adjacentCityKeys = new Set<string>();
  for (const node of nodes) {
    tileIds.add(node.tileId);
    const tile = Object.values(state.board).find((t) => t.id === node.tileId)!;
    for (const ci of node.cityIndices) {
      // Expand to full connected city — use representative key of each city component.
      const city = collectConnectedCity(state, tile.id, ci);
      if (city.nodes.length === 0) continue;
      const rep = city.nodes.map((n) => `${n.tileId}:${n.index}`).sort()[0]!;
      adjacentCityKeys.add(rep);
    }
  }

  return { nodes, tileIds: [...tileIds], adjacentCityKeys: [...adjacentCityKeys] };
}

export function meeplesOnSegments(
  state: CarcassonneState,
  kind: CarcassonneFeatureKind,
  nodes: Array<{ tileId: string; index: number }>,
): CarcassonneMeeple[] {
  const keys = new Set(nodes.map((n) => `${n.tileId}:${n.index}`));
  return state.meeples.filter((m) => {
    if (m.kind !== kind) return false;
    if (kind === 'cloister') return keys.has(`${m.tileId}:0`) || m.tileId === nodes[0]?.tileId;
    return keys.has(`${m.tileId}:${m.featureIndex}`);
  });
}

export function majorityWinners(meeples: CarcassonneMeeple[]): string[] {
  if (meeples.length === 0) return [];
  const counts = new Map<string, number>();
  for (const m of meeples) {
    counts.set(m.playerId, (counts.get(m.playerId) ?? 0) + 1);
  }
  let best = 0;
  for (const c of counts.values()) best = Math.max(best, c);
  return [...counts.entries()].filter(([, c]) => c === best).map(([id]) => id);
}

export function scoreCityPoints(city: ConnectedCity, completed: boolean): number {
  const tiles = city.tileIds.length;
  if (completed) return tiles * 2 + city.pennants * 2;
  return tiles + city.pennants;
}

export function scoreRoadPoints(road: ConnectedRoad): number {
  return road.tileIds.length;
}

export function scoreCloisterPoints(surround: number, completed: boolean): number {
  if (completed) return 9;
  return 1 + surround;
}

/** Features completed by the presence of `placed` (including neighbor cloisters). */
export function findCompletedFeatures(
  state: CarcassonneState,
  placed: CarcassonnePlacedTile,
): Array<{
  kind: 'city' | 'road' | 'cloister';
  tileId: string;
  featureIndex: number;
  city?: ConnectedCity;
  road?: ConnectedRoad;
  cloisterTile?: CarcassonnePlacedTile;
}> {
  const out: Array<{
    kind: 'city' | 'road' | 'cloister';
    tileId: string;
    featureIndex: number;
    city?: ConnectedCity;
    road?: ConnectedRoad;
    cloisterTile?: CarcassonnePlacedTile;
  }> = [];
  const seen = new Set<string>();

  for (const node of cityNodesOnTile(placed)) {
    const city = collectConnectedCity(state, placed.id, node.index);
    if (!isCityComplete(city)) continue;
    const key = city.nodes
      .map((n) => `${n.tileId}:city:${n.index}`)
      .sort()
      .join('|');
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ kind: 'city', tileId: placed.id, featureIndex: node.index, city });
  }

  for (const node of roadNodesOnTile(placed)) {
    const road = collectConnectedRoad(state, placed.id, node.index);
    if (!isRoadComplete(road)) continue;
    const key = road.nodes
      .map((n) => `${n.tileId}:road:${n.index}`)
      .sort()
      .join('|');
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ kind: 'road', tileId: placed.id, featureIndex: node.index, road });
  }

  // Cloisters: placed tile itself + any neighbor cloister now completed.
  const cloisterTiles: CarcassonnePlacedTile[] = [];
  if (getTileDef(placed.letter).cloister) cloisterTiles.push(placed);
  for (let dy = -1; dy <= 1; dy += 1) {
    for (let dx = -1; dx <= 1; dx += 1) {
      if (dx === 0 && dy === 0) continue;
      const t = tileAt(state, placed.x + dx, placed.y + dy);
      if (t && getTileDef(t.letter).cloister) cloisterTiles.push(t);
    }
  }
  for (const t of cloisterTiles) {
    if (!isCloisterComplete(state, t)) continue;
    const key = `cloister:${t.id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ kind: 'cloister', tileId: t.id, featureIndex: 0, cloisterTile: t });
  }

  return out;
}

export function featureOccupied(
  state: CarcassonneState,
  kind: CarcassonneFeatureKind,
  tileId: string,
  featureIndex: number,
): boolean {
  if (kind === 'cloister') {
    return state.meeples.some((m) => m.kind === 'cloister' && m.tileId === tileId);
  }
  if (kind === 'city') {
    const city = collectConnectedCity(state, tileId, featureIndex);
    return meeplesOnSegments(state, 'city', city.nodes).length > 0;
  }
  if (kind === 'road') {
    const road = collectConnectedRoad(state, tileId, featureIndex);
    return meeplesOnSegments(state, 'road', road.nodes).length > 0;
  }
  const field = collectConnectedField(state, tileId, featureIndex);
  return meeplesOnSegments(state, 'field', field.nodes).length > 0;
}

export function listLegalMeepleSlots(
  state: CarcassonneState,
  tileId: string,
): CarcassonneLegalMeepleSlot[] {
  const tile = Object.values(state.board).find((t) => t.id === tileId);
  if (!tile) return [];
  const def = getTileDef(tile.letter);
  const slots: CarcassonneLegalMeepleSlot[] = [];

  def.cities.forEach((_, index) => {
    if (!featureOccupied(state, 'city', tileId, index)) {
      slots.push({ kind: 'city', featureIndex: index, farmer: false });
    }
  });
  def.roads.forEach((_, index) => {
    if (!featureOccupied(state, 'road', tileId, index)) {
      slots.push({ kind: 'road', featureIndex: index, farmer: false });
    }
  });
  if (def.cloister && !featureOccupied(state, 'cloister', tileId, 0)) {
    slots.push({ kind: 'cloister', featureIndex: 0, farmer: false });
  }
  def.fields.forEach((_, index) => {
    if (!featureOccupied(state, 'field', tileId, index)) {
      slots.push({ kind: 'field', featureIndex: index, farmer: true });
    }
  });
  return slots;
}

export function applyScoreToPlayers(
  state: CarcassonneState,
  playerIds: string[],
  points: number,
): void {
  for (const id of playerIds) {
    const seat = state.players[id];
    if (seat) seat.score += points;
  }
}

export function returnMeeples(
  state: CarcassonneState,
  meeples: CarcassonneMeeple[],
  trackReturned: boolean,
): void {
  const ids = new Set(meeples.map((m) => m.id));
  state.meeples = state.meeples.filter((m) => !ids.has(m.id));
  for (const m of meeples) {
    const seat = state.players[m.playerId];
    if (seat) seat.meeplesInSupply += 1;
    if (trackReturned) state.returnedMeepleIdsThisTurn.push(m.id);
  }
}

export function scoreCompletedFeatures(
  state: CarcassonneState,
  placed: CarcassonnePlacedTile,
  nextScoreId: () => string,
): CarcassonneScoreEvent[] {
  const events: CarcassonneScoreEvent[] = [];
  const completed = findCompletedFeatures(state, placed);

  for (const feat of completed) {
    if (feat.kind === 'city' && feat.city) {
      const onIt = meeplesOnSegments(state, 'city', feat.city.nodes);
      const winners = majorityWinners(onIt);
      const points = scoreCityPoints(feat.city, true);
      if (winners.length) applyScoreToPlayers(state, winners, points);
      returnMeeples(state, onIt, true);
      events.push({
        id: nextScoreId(),
        kind: 'city',
        points,
        playerIds: winners,
        tileIds: feat.city.tileIds,
        endGame: false,
      });
    } else if (feat.kind === 'road' && feat.road) {
      const onIt = meeplesOnSegments(state, 'road', feat.road.nodes);
      const winners = majorityWinners(onIt);
      const points = scoreRoadPoints(feat.road);
      if (winners.length) applyScoreToPlayers(state, winners, points);
      returnMeeples(state, onIt, true);
      events.push({
        id: nextScoreId(),
        kind: 'road',
        points,
        playerIds: winners,
        tileIds: feat.road.tileIds,
        endGame: false,
      });
    } else if (feat.kind === 'cloister' && feat.cloisterTile) {
      const onIt = state.meeples.filter(
        (m) => m.kind === 'cloister' && m.tileId === feat.cloisterTile!.id,
      );
      const winners = majorityWinners(onIt);
      const points = 9;
      if (winners.length) applyScoreToPlayers(state, winners, points);
      returnMeeples(state, onIt, true);
      events.push({
        id: nextScoreId(),
        kind: 'cloister',
        points,
        playerIds: winners,
        tileIds: [feat.cloisterTile.id],
        endGame: false,
      });
    }
  }
  return events;
}

/** End-game incomplete features + farmers. */
export function scoreEndGame(
  state: CarcassonneState,
  nextScoreId: () => string,
): CarcassonneScoreEvent[] {
  const events: CarcassonneScoreEvent[] = [];
  const scoredCities = new Set<string>();
  const scoredRoads = new Set<string>();
  const scoredCloisters = new Set<string>();
  const scoredFields = new Set<string>();

  for (const tile of Object.values(state.board)) {
    const def = getTileDef(tile.letter);

    def.cities.forEach((_, index) => {
      const city = collectConnectedCity(state, tile.id, index);
      const key = city.nodes
        .map((n) => `${n.tileId}:${n.index}`)
        .sort()
        .join('|');
      if (!key || scoredCities.has(key)) return;
      scoredCities.add(key);
      if (isCityComplete(city)) return; // already scored during play
      const onIt = meeplesOnSegments(state, 'city', city.nodes);
      if (onIt.length === 0) return;
      const winners = majorityWinners(onIt);
      const points = scoreCityPoints(city, false);
      applyScoreToPlayers(state, winners, points);
      returnMeeples(state, onIt, false);
      events.push({
        id: nextScoreId(),
        kind: 'city',
        points,
        playerIds: winners,
        tileIds: city.tileIds,
        endGame: true,
      });
    });

    def.roads.forEach((_, index) => {
      const road = collectConnectedRoad(state, tile.id, index);
      const key = road.nodes
        .map((n) => `${n.tileId}:${n.index}`)
        .sort()
        .join('|');
      if (!key || scoredRoads.has(key)) return;
      scoredRoads.add(key);
      if (isRoadComplete(road)) return;
      const onIt = meeplesOnSegments(state, 'road', road.nodes);
      if (onIt.length === 0) return;
      const winners = majorityWinners(onIt);
      const points = scoreRoadPoints(road);
      applyScoreToPlayers(state, winners, points);
      returnMeeples(state, onIt, false);
      events.push({
        id: nextScoreId(),
        kind: 'road',
        points,
        playerIds: winners,
        tileIds: road.tileIds,
        endGame: true,
      });
    });

    if (def.cloister) {
      if (scoredCloisters.has(tile.id)) continue;
      scoredCloisters.add(tile.id);
      if (isCloisterComplete(state, tile)) continue;
      const onIt = state.meeples.filter((m) => m.kind === 'cloister' && m.tileId === tile.id);
      if (onIt.length === 0) continue;
      const winners = majorityWinners(onIt);
      const surround = cloisterSurroundCount(state, tile);
      const points = scoreCloisterPoints(surround, false);
      applyScoreToPlayers(state, winners, points);
      returnMeeples(state, onIt, false);
      events.push({
        id: nextScoreId(),
        kind: 'cloister',
        points,
        playerIds: winners,
        tileIds: [tile.id],
        endGame: true,
      });
    }
  }

  // Farmers — after incomplete city/road/cloister scoring; farmers stay until now.
  for (const tile of Object.values(state.board)) {
    const def = getTileDef(tile.letter);
    def.fields.forEach((_, index) => {
      const field = collectConnectedField(state, tile.id, index);
      const key = field.nodes
        .map((n) => `${n.tileId}:${n.index}`)
        .sort()
        .join('|');
      if (!key || scoredFields.has(key)) return;
      scoredFields.add(key);
      const onIt = meeplesOnSegments(state, 'field', field.nodes);
      if (onIt.length === 0) return;

      // Count each completed adjacent city once.
      const completedCityReps = new Set<string>();
      for (const cityKey of field.adjacentCityKeys) {
        const [tileId, idxStr] = cityKey.split(':');
        const city = collectConnectedCity(state, tileId!, Number(idxStr));
        if (!isCityComplete(city)) continue;
        const rep = city.nodes
          .map((n) => `${n.tileId}:${n.index}`)
          .sort()
          .join('|');
        completedCityReps.add(rep);
      }
      const cityCount = completedCityReps.size;
      const points = cityCount * 3;
      const winners = majorityWinners(onIt);
      if (points > 0 && winners.length) applyScoreToPlayers(state, winners, points);
      returnMeeples(state, onIt, false);
      events.push({
        id: nextScoreId(),
        kind: 'field',
        points,
        playerIds: winners,
        tileIds: field.tileIds,
        endGame: true,
      });
    });
  }

  return events;
}

export function buildBoardView(state: CarcassonneState): CarcassonneBoardTileView[] {
  return Object.values(state.board).map((t) => ({
    ...t,
    meeples: state.meeples
      .filter((m) => m.tileId === t.id)
      .map((m) => ({
        id: m.id,
        playerId: m.playerId,
        color: state.players[m.playerId]!.color,
        kind: m.kind,
        featureIndex: m.featureIndex,
        farmer: m.farmer,
      })),
  }));
}

/** Whether two city segments on different tiles are connected only via edge (not corner). */
export function citiesShareEdge(
  state: CarcassonneState,
  aTileId: string,
  aIndex: number,
  bTileId: string,
  bIndex: number,
): boolean {
  const city = collectConnectedCity(state, aTileId, aIndex);
  return city.nodes.some((n) => n.tileId === bTileId && n.index === bIndex);
}
