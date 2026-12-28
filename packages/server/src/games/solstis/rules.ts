import {
  SOLSTIS_LAND_TILE_IDS,
  SOLSTIS_MAX_PLAYERS,
  SOLSTIS_MIN_PLAYERS,
  SOLSTIS_VALID_SQUARES,
  allNormalSpiritIds,
  isValidPanoramaPosition,
  landMatchesDisplay,
  orthogonalNeighbors,
  parseLandTileId,
  parseSolstisLobbyOptions,
  positionKey,
  scoreSolstisPlayer,
  type Player,
  type SolstisAction,
  type SolstisDisplayStack,
  type SolstisLandTileId,
  type SolstisPanoramaCell,
  type SolstisPanoramaGrid,
  type SolstisPlayerSeat,
  type SolstisPosition,
  type SolstisResume,
  type SolstisSpiritId,
  type SolstisState,
} from 'shared';
import { GameActionRejectedError } from '../../game-action-rejected.js';

function reject(message: string): never {
  throw new GameActionRejectedError(message);
}

function requireCond(cond: unknown, message: string): asserts cond {
  if (!cond) reject(message);
}

function shuffle<T>(arr: readonly T[], rng: () => number = Math.random): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

function clone(state: SolstisState): SolstisState {
  return structuredClone(state);
}

function emit(state: SolstisState, message: string, kind = 'event'): void {
  state.eventSeq += 1;
  state.lastEvent = message;
  state.motion = { seq: state.eventSeq, kind, message };
  state.history.push(message);
  if (state.history.length > 40) state.history.shift();
}

function seat(state: SolstisState, playerId: string): SolstisPlayerSeat {
  const s = state.seats[playerId];
  requireCond(s, 'ไม่พบผู้เล่น');
  return s;
}

function currentId(state: SolstisState): string {
  return state.playerOrder[state.currentPlayerIndex]!;
}

function opponentId(state: SolstisState, playerId: string): string {
  const other = state.playerOrder.find((id) => id !== playerId);
  requireCond(other, 'ต้องมีผู้เล่น 2 คน');
  return other;
}

function syncHandCount(s: SolstisPlayerSeat): void {
  s.handCount = s.hand.length;
}

function panoramaHasAnyTile(s: SolstisPlayerSeat): boolean {
  return Object.keys(s.panorama).length > 0;
}

function panoramaHasLand(s: SolstisPlayerSeat): boolean {
  return Object.values(s.panorama).some((c) => c.kind === 'land');
}

function toGrid(panorama: Record<string, SolstisPanoramaCell>): SolstisPanoramaGrid {
  const grid: SolstisPanoramaGrid = {};
  for (const [k, cell] of Object.entries(panorama)) {
    if (cell.kind === 'land' && cell.tileId) {
      grid[k] = { kind: 'land', tileId: cell.tileId };
    } else if (cell.kind === 'rainbow') {
      grid[k] = { kind: 'rainbow' };
    }
  }
  return grid;
}

function spiritsCoveringCell(
  seatPlayer: SolstisPlayerSeat,
  row: number,
  column: number,
): SolstisSpiritId[] {
  const covering: SolstisSpiritId[] = [];
  for (const placed of seatPlayer.placedSpirits) {
    const parsed = placed.squareKey.match(/^sq-(\d+)-(\d+)$/);
    if (!parsed) continue;
    const top = Number(parsed[1]);
    const left = Number(parsed[2]);
    if (row >= top && row <= top + 1 && column >= left && column <= left + 1) {
      covering.push(placed.spiritId);
    }
  }
  return covering;
}

/** Valid rainbow placement spots: empty valid cells orthogonally adjacent to an existing tile. */
export function validRainbowPositions(seatPlayer: SolstisPlayerSeat): SolstisPosition[] {
  if (!panoramaHasAnyTile(seatPlayer)) {
    // First rainbow before any land is set aside — no board placements yet.
    return [];
  }
  const occupied = new Set(Object.keys(seatPlayer.panorama));
  const candidates = new Set<string>();
  for (const key of occupied) {
    const [r, c] = key.split('-').map(Number);
    for (const n of orthogonalNeighbors(r!, c!)) {
      const nk = positionKey(n.row, n.column);
      if (!occupied.has(nk) && isValidPanoramaPosition(n.row, n.column)) {
        candidates.add(nk);
      }
    }
  }
  return [...candidates].map((k) => {
    const [row, column] = k.split('-').map(Number) as [number, number];
    return { row: row as SolstisPosition['row'], column: column as SolstisPosition['column'] };
  });
}

function completedOpenSquares(seatPlayer: SolstisPlayerSeat): string[] {
  const occupied = new Set(Object.keys(seatPlayer.panorama));
  const open: string[] = [];
  for (const sq of SOLSTIS_VALID_SQUARES) {
    if (seatPlayer.consumedSquares[sq.key]) continue;
    if (sq.cells.every((c) => occupied.has(positionKey(c.row, c.column)))) {
      open.push(sq.key);
    }
  }
  return open;
}

function noteNewlyCompleted(state: SolstisState, playerId: string): void {
  const s = seat(state, playerId);
  const open = completedOpenSquares(s);
  for (const key of open) {
    if (!state.turnCompletedSquares.includes(key)) {
      state.turnCompletedSquares.push(key);
    }
  }
}

function eligibleDisplayIndexes(state: SolstisState, tileId: SolstisLandTileId): number[] {
  const out: number[] = [];
  state.display.forEach((stack, i) => {
    if (landMatchesDisplay(tileId, stack.faceUp)) out.push(i);
  });
  return out;
}

/**
 * Implementation choice: Beetle flips the face-down tile underneath, like a normal capture.
 */
function removeDisplayStack(state: SolstisState, index: number): SolstisLandTileId {
  requireCond(index >= 0 && index < state.display.length, 'ตำแหน่งแถวแสดงไม่ถูกต้อง');
  const stack = state.display[index]!;
  const taken = stack.faceUp;
  if (stack.faceDown) {
    state.display[index] = { faceDown: null, faceUp: stack.faceDown };
  } else {
    state.display.splice(index, 1);
  }
  return taken;
}

function drawLand(state: SolstisState): SolstisLandTileId | null {
  return state.landDrawPile.shift() ?? null;
}

function takeRainbowFromSupply(state: SolstisState): boolean {
  if (state.rainbowSupply <= 0) return false;
  state.rainbowSupply -= 1;
  return true;
}

/**
 * Place a land tile at its fixed position. Handles rainbow relocation / covered discard.
 * Implementation choice: resolve each displaced Rainbow before placing the next Land tile.
 * Returns whether a rainbow must be relocated (caller queues place_rainbow).
 */
function placeLandTile(
  state: SolstisState,
  playerId: string,
  tileId: SolstisLandTileId,
): { needsRainbowRelocate: boolean } {
  const s = seat(state, playerId);
  const pos = parseLandTileId(tileId);
  requireCond(pos, 'กระเบื้องทิวทัศน์ไม่ถูกต้อง');
  const key = positionKey(pos.row, pos.column);
  const existing = s.panorama[key];

  if (existing?.kind === 'land') {
    reject('ตำแหน่งนี้มีกระเบื้องทิวทัศน์แล้ว');
  }

  if (existing?.kind === 'rainbow') {
    const covering = spiritsCoveringCell(s, pos.row, pos.column);
    if (covering.length > 0) {
      // Rainbow blocked by Spirit(s): keep rainbow, remove incoming land permanently.
      emit(state, `${s.name} ไม่สามารถวาง ${tileId} — สายรุ้งถูกวิญญาณทับ`);
      return { needsRainbowRelocate: false };
    }
    // Free rainbow: set aside, place land, then relocate rainbow.
    delete s.panorama[key];
    s.panorama[key] = { kind: 'land', tileId };
    noteNewlyCompleted(state, playerId);
    return { needsRainbowRelocate: true };
  }

  s.panorama[key] = { kind: 'land', tileId };
  noteNewlyCompleted(state, playerId);
  return { needsRainbowRelocate: false };
}

function grantRainbow(state: SolstisState): number {
  if (!takeRainbowFromSupply(state)) return 0;
  return 1;
}

function queueRainbowPlacement(
  state: SolstisState,
  playerId: string,
  count: number,
  reason: 'second_chance' | 'trout' | 'relocate' | 'aside_release',
  resume: SolstisResume,
): boolean {
  if (count <= 0) return false;
  const s = seat(state, playerId);
  if (!panoramaHasAnyTile(s) && !panoramaHasLand(s)) {
    // No tiles yet: set aside (official rulebook).
    s.asideRainbows += count;
    emit(state, `${s.name} เก็บสายรุ้งไว้ข้างๆ ${count} แผ่น (รอวางทิวทัศน์แรก)`);
    return false;
  }
  // If only aside rainbows and lands exist, place normally.
  state.phase = 'place_rainbow';
  state.pending = {
    kind: 'place_rainbow',
    playerId,
    remaining: count,
    reason,
    resume,
  };
  return true;
}

function tryReleaseAside(state: SolstisState, playerId: string, resume: SolstisResume): boolean {
  const s = seat(state, playerId);
  if (s.asideRainbows <= 0 || !panoramaHasLand(s)) return false;
  const n = s.asideRainbows;
  s.asideRainbows = 0;
  return queueRainbowPlacement(state, playerId, n, 'aside_release', resume);
}

function afterLandPlacements(
  state: SolstisState,
  playerId: string,
  relocateCount: number,
): SolstisState {
  const resume: SolstisResume = { type: 'after_placements_check_spirit' };
  if (relocateCount > 0) {
    queueRainbowPlacement(state, playerId, relocateCount, 'relocate', resume);
    return state;
  }
  if (tryReleaseAside(state, playerId, resume)) return state;
  return checkSpiritOrFinish(state, playerId);
}

function checkSpiritOrFinish(state: SolstisState, playerId: string): SolstisState {
  const s = seat(state, playerId);
  if (!state.spiritEncounterUsedThisTurn) {
    const open = state.turnCompletedSquares.filter((k) => !s.consumedSquares[k]);
    const hasSpirits = state.spiritDrawPile.length > 0 || state.spiritFaceUp.length > 0;
    if (open.length > 0 && hasSpirits) {
      state.phase = 'spirit_encounter';
      state.pending = {
        kind: 'spirit_encounter',
        playerId,
        openSquareKeys: open,
      };
      emit(state, `${s.name} พบวิญญาณ — เลือกจั่ว 2 หรือหยิบจากกองหน้าขึ้น`);
      return state;
    }
    // Mark leftover completed squares as empty (cannot be used later).
    for (const key of open) {
      s.consumedSquares[key] = 'empty';
    }
  } else {
    // Squares completed by brown-spirit effects after the encounter cannot grant more Spirits.
    for (const key of state.turnCompletedSquares) {
      if (!s.consumedSquares[key]) s.consumedSquares[key] = 'empty';
    }
  }
  return finishTurn(state, playerId);
}

function finishTurn(state: SolstisState, playerId: string): SolstisState {
  state.pending = null;
  state.turnCompletedSquares = [];
  state.spiritEncounterUsedThisTurn = false;

  // End-of-turn draw (skip when land pile empty).
  const drawN = state.deerDrawBonus ? 2 : 1;
  state.deerDrawBonus = false;
  if (state.landDrawPile.length > 0) {
    const s = seat(state, playerId);
    for (let i = 0; i < drawN; i++) {
      const t = drawLand(state);
      if (!t) break;
      s.hand.push(t);
    }
    syncHandCount(s);
    emit(state, `${s.name} จั่วกระเบื้องทิวทัศน์`);
  }

  if (state.marmotExtraTurn) {
    state.marmotExtraTurn = false;
    state.phase = 'turn';
    state.consecutiveSkips = 0;
    ensureHandOrSkip(state);
    emit(state, `${seat(state, playerId).name} ได้เทิร์นพิเศษจากมาร์มอต`);
    return state;
  }

  // Advance to next player.
  state.currentPlayerIndex = (state.currentPlayerIndex + 1) % state.playerOrder.length;
  state.phase = 'turn';
  return beginTurn(state);
}

function ensureHandOrSkip(state: SolstisState): void {
  const pid = currentId(state);
  const s = seat(state, pid);
  // Implementation choice: empty hand while draw pile remains → draw one.
  if (s.hand.length === 0 && state.landDrawPile.length > 0) {
    const t = drawLand(state);
    if (t) {
      s.hand.push(t);
      syncHandCount(s);
    }
  }
}

function playerCanCapture(state: SolstisState, playerId: string): boolean {
  const s = seat(state, playerId);
  if (state.landDrawPile.length > 0) {
    // Mid-game: can always attempt play (second chance available if pile non-empty).
    return s.hand.length > 0;
  }
  // No second chance without land draw pile — must play a hand tile that captures.
  return s.hand.some((t) => eligibleDisplayIndexes(state, t).length > 0);
}

function beginTurn(state: SolstisState): SolstisState {
  ensureHandOrSkip(state);
  const pid = currentId(state);
  const s = seat(state, pid);

  if (!playerCanCapture(state, pid)) {
    state.consecutiveSkips += 1;
    emit(state, `${s.name} ข้ามเทิร์น — จับคู่ไม่ได้`);
    if (state.consecutiveSkips >= 2) {
      return startEndGame(state);
    }
    state.currentPlayerIndex = (state.currentPlayerIndex + 1) % state.playerOrder.length;
    // Avoid infinite loop if neither can play.
    if (!playerCanCapture(state, currentId(state))) {
      return startEndGame(state);
    }
    state.consecutiveSkips = 1;
    return beginTurn(state);
  }

  state.consecutiveSkips = 0;
  state.phase = 'turn';
  state.pending = null;
  state.turnCompletedSquares = [];
  state.spiritEncounterUsedThisTurn = false;
  state.deerDrawBonus = false;
  emit(state, `ตาของ ${s.name}`);
  return state;
}

function startEndGame(state: SolstisState): SolstisState {
  // Resolve Squirrel before Evil covering (implementation choice).
  for (const id of state.playerOrder) {
    const s = seat(state, id);
    const hasSquirrel = s.placedSpirits.some((p) => p.spiritId === 'squirrel');
    if (!hasSquirrel) continue;
    const tiles = [...s.hand];
    s.hand = [];
    syncHandCount(s);
    let relocates = 0;
    for (const tileId of tiles) {
      const key = positionKey(parseLandTileId(tileId)!.row, parseLandTileId(tileId)!.column);
      if (s.panorama[key]?.kind === 'land') continue; // already occupied — discard silently
      const result = placeLandTile(state, id, tileId);
      if (result.needsRainbowRelocate) relocates += 1;
    }
    // Squirrel creates no new Spirits — mark any new squares empty.
    for (const key of completedOpenSquares(s)) {
      if (!s.consumedSquares[key]) s.consumedSquares[key] = 'empty';
    }
    state.turnCompletedSquares = [];
    if (relocates > 0 || s.asideRainbows > 0) {
      // Player must place rainbows; then continue end-game for remaining seats.
      // For simplicity in end-game: auto-place rainbows on first valid spots to avoid deadlock.
      // Implementation choice: if multiple rainbows need placement at end, auto-place greedily
      // after Squirrel to keep scoring deterministic in tests; interactive placement during play.
      autoPlaceRainbows(state, id, relocates + s.asideRainbows);
      s.asideRainbows = 0;
    }
    emit(state, `${s.name} ใช้กระรอก — วางกระเบื้องที่เหลือในมือ`);
  }

  if (state.evilHolderId) {
    const holderId = state.evilHolderId;
    const holder = seat(state, holderId);
    const coverable = holder.placedSpirits.map((p) => p.spiritId).filter((id) => id !== 'evil');
    if (coverable.length === 0) {
      state.evilCoveredSpiritId = null;
      return finalizeScores(state);
    }
    state.phase = 'end_evil_cover';
    state.pending = {
      kind: 'end_evil_cover',
      holderId,
      chooserId: opponentId(state, holderId),
    };
    emit(state, 'คู่แข่งเลือกวิญญาณที่ถูกวิญญาณชั่วร้ายทับ');
    return state;
  }

  return finalizeScores(state);
}

/**
 * Implementation choice: during end-game Squirrel resolution, auto-place rainbows
 * on the first valid adjacent empty cells (sorted) to avoid interactive deadlock in scoring.
 */
function autoPlaceRainbows(state: SolstisState, playerId: string, count: number): void {
  const s = seat(state, playerId);
  let left = count;
  let guard = 0;
  while (left > 0 && guard++ < 48) {
    const spots = validRainbowPositions(s);
    if (spots.length === 0) break;
    spots.sort((a, b) => a.row - b.row || a.column - b.column);
    const spot = spots[0]!;
    s.panorama[positionKey(spot.row, spot.column)] = { kind: 'rainbow' };
    left -= 1;
  }
}

function finalizeScores(state: SolstisState): SolstisState {
  const scores = state.playerOrder.map((id) => {
    const s = seat(state, id);
    return scoreSolstisPlayer({
      playerId: id,
      name: s.name,
      grid: toGrid(s.panorama),
      placedSpirits: s.placedSpirits,
      evilCoveredSpiritId: state.evilHolderId === id ? state.evilCoveredSpiritId : null,
    });
  });
  state.scores = scores;
  const best = Math.max(...scores.map((sc) => sc.total));
  const winners = scores.filter((sc) => sc.total === best).map((sc) => sc.playerId);
  state.winners = winners;
  state.phase = 'game_over';
  state.pending = null;
  state.result = {
    winners,
    reason:
      winners.length > 1
        ? `เสมอกันที่ ${best} ดาว`
        : `${seat(state, winners[0]!).name} ชนะด้วย ${best} ดาว`,
  };
  emit(state, state.result.reason, 'game_over');
  return state;
}

function passEvilIfNeeded(state: SolstisState, newSpiritOwnerId: string): void {
  if (!state.evilHolderId) return;
  if (state.evilHolderId !== newSpiritOwnerId) return;
  // Holder encounters a new Spirit → give Evil to opponent.
  const next = opponentId(state, newSpiritOwnerId);
  state.evilHolderId = next;
  emit(
    state,
    `${seat(state, newSpiritOwnerId).name} ส่งวิญญาณชั่วร้ายให้ ${seat(state, next).name}`,
  );
}

function activateBrownSpirit(
  state: SolstisState,
  playerId: string,
  spiritId: SolstisSpiritId,
): SolstisState {
  const s = seat(state, playerId);
  switch (spiritId) {
    case 'trout': {
      if (!takeRainbowFromSupply(state)) {
        emit(state, 'สายรุ้งหมด — ข้ามเอฟเฟกต์ปลาเทราต์');
        return checkSpiritOrFinish(state, playerId);
      }
      if (queueRainbowPlacement(state, playerId, 1, 'trout', { type: 'spirit_effect_done' })) {
        return state;
      }
      return checkSpiritOrFinish(state, playerId);
    }
    case 'deer': {
      if (s.hand.length === 0) {
        emit(state, 'มือว่าง — ข้ามเอฟเฟกต์กวาง');
        state.deerDrawBonus = true;
        return checkSpiritOrFinish(state, playerId);
      }
      state.phase = 'spirit_effect';
      state.pending = {
        kind: 'spirit_effect',
        playerId,
        spiritId: 'deer',
        effect: { type: 'deer' },
      };
      state.deerDrawBonus = true;
      emit(state, `${s.name} เลือกกระเบื้องจากมือวางลง (กวาง)`);
      return state;
    }
    case 'bear': {
      const t = drawLand(state);
      if (t) {
        s.hand.push(t);
        syncHandCount(s);
        emit(state, `${s.name} จั่วเข้ามือจากหมี`);
      } else {
        emit(state, 'กองจั่วหมด — ข้ามเอฟเฟกต์หมี');
      }
      return checkSpiritOrFinish(state, playerId);
    }
    case 'eagle': {
      const t = drawLand(state);
      if (!t) {
        emit(state, 'กองจั่วหมด — ข้ามเอฟเฟกต์นกอินทรี');
        return checkSpiritOrFinish(state, playerId);
      }
      const result = placeLandTile(state, playerId, t);
      emit(state, `${s.name} วางกระเบื้องจากนกอินทรี`);
      return afterLandPlacements(state, playerId, result.needsRainbowRelocate ? 1 : 0);
    }
    case 'beetle': {
      if (state.display.length === 0) {
        emit(state, 'แถวแสดงว่าง — ข้ามเอฟเฟกต์ด้วง');
        return checkSpiritOrFinish(state, playerId);
      }
      state.phase = 'spirit_effect';
      state.pending = {
        kind: 'spirit_effect',
        playerId,
        spiritId: 'beetle',
        effect: {
          type: 'beetle',
          eligibleStackIndexes: state.display.map((_, i) => i),
        },
      };
      emit(state, `${s.name} เลือกกระเบื้องจากแถวแสดง (ด้วง)`);
      return state;
    }
    case 'dragonfly': {
      const opp = seat(state, opponentId(state, playerId));
      if (opp.hand.length === 0) {
        emit(state, 'มือคู่แข่งว่าง — ข้ามเอฟเฟกต์แมลงปอ');
        return checkSpiritOrFinish(state, playerId);
      }
      const idx = Math.floor(Math.random() * opp.hand.length);
      const stolen = opp.hand.splice(idx, 1)[0]!;
      syncHandCount(opp);
      const result = placeLandTile(state, playerId, stolen);
      if (state.landDrawPile.length > 0) {
        const rep = drawLand(state);
        if (rep) {
          opp.hand.push(rep);
          syncHandCount(opp);
        }
      }
      emit(state, `${s.name} ขโมยกระเบื้องด้วยแมลงปอ`);
      return afterLandPlacements(state, playerId, result.needsRainbowRelocate ? 1 : 0);
    }
    case 'marmot': {
      state.marmotExtraTurn = true;
      emit(state, `${s.name} ได้เทิร์นพิเศษจากมาร์มอต`);
      return checkSpiritOrFinish(state, playerId);
    }
    default:
      return checkSpiritOrFinish(state, playerId);
  }
}

function placeSpiritOnSquare(
  state: SolstisState,
  playerId: string,
  spiritId: SolstisSpiritId,
  squareKeyStr: string,
  alsoKeepEvil: boolean,
): SolstisState {
  const s = seat(state, playerId);
  requireCond(
    state.pending &&
      (state.pending.kind === 'place_spirit' || state.pending.kind === 'spirit_encounter'),
    'ไม่ได้อยู่ขั้นตอนวางวิญญาณ',
  );
  const open =
    state.pending!.kind === 'place_spirit'
      ? state.pending.openSquareKeys
      : state.pending!.kind === 'spirit_encounter'
        ? state.pending.openSquareKeys
        : [];
  requireCond(open.includes(squareKeyStr), 'ตำแหน่งสี่เหลี่ยมไม่ถูกต้อง');
  requireCond(!s.consumedSquares[squareKeyStr], 'ตำแหน่งนี้ถูกใช้แล้ว');

  passEvilIfNeeded(state, playerId);

  s.placedSpirits.push({ spiritId, squareKey: squareKeyStr });
  s.consumedSquares[squareKeyStr] = spiritId;
  // Other completed squares this turn become empty permanently.
  for (const key of open) {
    if (key !== squareKeyStr && !s.consumedSquares[key]) {
      s.consumedSquares[key] = 'empty';
    }
  }
  state.spiritEncounterUsedThisTurn = true;
  state.turnCompletedSquares = [];

  if (alsoKeepEvil) {
    state.evilHolderId = playerId;
    emit(state, `${s.name} ได้วิญญาณชั่วร้ายไว้ข้างพาโนรามา`);
  }

  emit(state, `${s.name} วางวิญญาณ ${spiritId}`);
  return activateBrownSpirit(state, playerId, spiritId);
}

function applyCapture(
  state: SolstisState,
  playerId: string,
  playedTileId: SolstisLandTileId,
  displayIndex: number,
  removePlayedFromHand: boolean,
): SolstisState {
  const s = seat(state, playerId);
  if (removePlayedFromHand) {
    const hi = s.hand.indexOf(playedTileId);
    requireCond(hi >= 0, 'ไม่มีกระเบื้องนี้ในมือ');
    s.hand.splice(hi, 1);
    syncHandCount(s);
  }

  const captured = removeDisplayStack(state, displayIndex);
  let relocates = 0;
  const r1 = placeLandTile(state, playerId, playedTileId);
  if (r1.needsRainbowRelocate) relocates += 1;
  const r2 = placeLandTile(state, playerId, captured);
  if (r2.needsRainbowRelocate) relocates += 1;

  emit(state, `${s.name} จับคู่ ${playedTileId} กับ ${captured}`);
  return afterLandPlacements(state, playerId, relocates);
}

function handleSecondChanceMiss(
  state: SolstisState,
  playerId: string,
  tileId: SolstisLandTileId,
): SolstisState {
  // Add second-chance tile to display, grant rainbow.
  state.display.push({ faceDown: null, faceUp: tileId });
  const got = grantRainbow(state);
  emit(state, `${seat(state, playerId).name} จับคู่ไม่สำเร็จ — ได้สายรุ้ง`);
  if (got > 0) {
    if (
      queueRainbowPlacement(state, playerId, 1, 'second_chance', {
        type: 'after_placements_check_spirit',
      })
    ) {
      return state;
    }
  }
  return checkSpiritOrFinish(state, playerId);
}

export function createSolstisState(players: Player[], options?: unknown): SolstisState {
  requireCond(
    players.length >= SOLSTIS_MIN_PLAYERS && players.length <= SOLSTIS_MAX_PLAYERS,
    'Solstis เล่นได้ 2 คนเท่านั้น',
  );
  const opts = parseSolstisLobbyOptions(options);
  const land = shuffle([...SOLSTIS_LAND_TILE_IDS]);
  const display: SolstisDisplayStack[] = [];
  for (let i = 0; i < 6; i++) {
    const faceDown = land.shift()!;
    const faceUp = land.shift()!;
    display.push({ faceDown, faceUp });
  }

  const order = shuffle(players.map((p) => p.id));
  const seats: Record<string, SolstisPlayerSeat> = {};
  for (const p of players) {
    const hand = [land.shift()!, land.shift()!, land.shift()!];
    seats[p.id] = {
      id: p.id,
      name: p.name,
      hand,
      panorama: {},
      placedSpirits: [],
      consumedSquares: {},
      asideRainbows: 0,
      handCount: 3,
    };
  }

  const spirits = shuffle(allNormalSpiritIds(opts.includeEvilSpirit));

  const state: SolstisState = {
    phase: 'turn',
    options: opts,
    playerOrder: order,
    seats,
    currentPlayerIndex: 0,
    marmotExtraTurn: false,
    deerDrawBonus: false,
    landDrawPile: land,
    display,
    rainbowSupply: 12,
    spiritDrawPile: spirits,
    spiritFaceUp: [],
    evilHolderId: null,
    evilCoveredSpiritId: null,
    pending: null,
    turnCompletedSquares: [],
    spiritEncounterUsedThisTurn: false,
    scores: null,
    winners: [],
    result: null,
    lastEvent: 'เริ่มเกม Solstis',
    eventSeq: 0,
    motion: null,
    history: ['เริ่มเกม Solstis'],
    consecutiveSkips: 0,
  };

  requireCond(state.landDrawPile.length === 30, 'กองจั่วต้องเหลือ 30 แผ่น');
  return beginTurn(state);
}

export function applySolstisAction(
  state: SolstisState,
  playerId: string,
  action: SolstisAction,
): SolstisState {
  const next = clone(state);
  if (next.phase === 'game_over') reject('เกมจบแล้ว');

  switch (action.type) {
    case 'play_tile': {
      requireCond(next.phase === 'turn', 'ยังไม่ถึงขั้นเล่นกระเบื้อง');
      requireCond(playerId === currentId(next), 'ยังไม่ถึงตาคุณ');
      const s = seat(next, playerId);
      requireCond(s.hand.includes(action.tileId), 'ไม่มีกระเบื้องนี้ในมือ');

      if (next.landDrawPile.length === 0) {
        // Must capture — no second chance.
        const eligible = eligibleDisplayIndexes(next, action.tileId);
        requireCond(eligible.length > 0, 'กองจั่วหมด — ต้องเล่นกระเบื้องที่จับคู่ได้เท่านั้น');
        next.phase = 'capture';
        next.pending = {
          kind: 'capture',
          playerId,
          playedTileId: action.tileId,
          source: 'hand',
          eligibleStackIndexes: eligible,
        };
        emit(next, `${s.name} เลือกกระเบื้อง — เลือกกระเบื้องที่จะจับ`);
        return next;
      }

      const eligible = eligibleDisplayIndexes(next, action.tileId);
      if (eligible.length > 0) {
        next.phase = 'capture';
        next.pending = {
          kind: 'capture',
          playerId,
          playedTileId: action.tileId,
          source: 'hand',
          eligibleStackIndexes: eligible,
        };
        emit(next, `${s.name} เลือกกระเบื้อง — เลือกกระเบื้องที่จะจับ`);
        return next;
      }

      // Second chance: add to display, draw, try again.
      const hi = s.hand.indexOf(action.tileId);
      s.hand.splice(hi, 1);
      syncHandCount(s);
      next.display.push({ faceDown: null, faceUp: action.tileId });
      emit(next, `${s.name} จับคู่ไม่ได้ — ได้โอกาสที่สอง`);

      const drawn = drawLand(next);
      if (!drawn) {
        // First tile already on display; pile empty so no second-chance draw — grant rainbow.
        const got = grantRainbow(next);
        emit(next, `${s.name} ไม่มีกองจั่วสำหรับโอกาสที่สอง — ได้สายรุ้ง`);
        if (got > 0) {
          if (
            queueRainbowPlacement(next, playerId, 1, 'second_chance', {
              type: 'after_placements_check_spirit',
            })
          ) {
            return next;
          }
        }
        return checkSpiritOrFinish(next, playerId);
      }

      const eligible2 = eligibleDisplayIndexes(next, drawn);
      if (eligible2.length > 0) {
        next.phase = 'second_chance_capture';
        next.pending = {
          kind: 'capture',
          playerId,
          playedTileId: drawn,
          source: 'second_chance',
          eligibleStackIndexes: eligible2,
        };
        emit(next, `${s.name} โอกาสที่สอง — เลือกกระเบื้องที่จะจับ`);
        return next;
      }

      return handleSecondChanceMiss(next, playerId, drawn);
    }

    case 'skip_turn': {
      requireCond(next.phase === 'turn', 'ข้ามได้เฉพาะตอนเริ่มเทิร์น');
      requireCond(playerId === currentId(next), 'ยังไม่ถึงตาคุณ');
      requireCond(next.landDrawPile.length === 0, 'ข้ามได้เมื่อกองจั่วหมดเท่านั้น');
      requireCond(!playerCanCapture(next, playerId), 'ยังจับคู่ได้ — ต้องเล่น');
      next.consecutiveSkips += 1;
      emit(next, `${seat(next, playerId).name} ข้ามเทิร์น`);
      if (next.consecutiveSkips >= 2) return startEndGame(next);
      next.currentPlayerIndex = (next.currentPlayerIndex + 1) % next.playerOrder.length;
      return beginTurn(next);
    }

    case 'choose_capture': {
      requireCond(
        next.phase === 'capture' || next.phase === 'second_chance_capture',
        'ไม่ได้อยู่ขั้นตอนจับคู่',
      );
      const pending = next.pending;
      requireCond(pending?.kind === 'capture', 'สถานะจับคู่ไม่ถูกต้อง');
      requireCond(pending.playerId === playerId, 'ยังไม่ถึงตาคุณ');
      requireCond(
        pending.eligibleStackIndexes.includes(action.displayIndex),
        'กระเบื้องนี้จับคู่ไม่ได้',
      );
      return applyCapture(
        next,
        playerId,
        pending.playedTileId,
        action.displayIndex,
        pending.source === 'hand',
      );
    }

    case 'place_rainbow': {
      requireCond(next.phase === 'place_rainbow', 'ไม่ได้อยู่ขั้นตอนวางสายรุ้ง');
      const pending = next.pending;
      requireCond(pending?.kind === 'place_rainbow', 'สถานะวางสายรุ้งไม่ถูกต้อง');
      requireCond(pending.playerId === playerId, 'ยังไม่ถึงตาคุณ');
      requireCond(isValidPanoramaPosition(action.row, action.column), 'ตำแหน่งไม่ถูกต้อง');
      const s = seat(next, playerId);
      const key = positionKey(action.row, action.column);
      requireCond(!s.panorama[key], 'ตำแหน่งนี้ไม่ว่าง');
      const valid = validRainbowPositions(s);
      requireCond(
        valid.some((p) => p.row === action.row && p.column === action.column),
        'สายรุ้งต้องติดกระเบื้องที่มีอยู่ด้านข้าง',
      );

      s.panorama[key] = { kind: 'rainbow' };
      // Moving a Rainbow that completes a 2x2 counts as creating that group.
      noteNewlyCompleted(next, playerId);
      pending.remaining -= 1;
      emit(next, `${s.name} วางสายรุ้งที่แถว ${action.row} คอลัมน์ ${action.column}`);

      if (pending.remaining > 0) {
        next.pending = { ...pending };
        return next;
      }

      const resume = pending.resume;
      next.pending = null;
      if (resume.type === 'after_placements_check_spirit' || resume.type === 'spirit_effect_done') {
        if (tryReleaseAside(next, playerId, resume)) return next;
        return checkSpiritOrFinish(next, playerId);
      }
      if (resume.type === 'finish_turn') return finishTurn(next, playerId);
      if (resume.type === 'end_game_scoring') return startEndGame(next);
      return checkSpiritOrFinish(next, playerId);
    }

    case 'spirit_draw_two': {
      requireCond(next.phase === 'spirit_encounter', 'ไม่ได้อยู่ขั้นตอนพบวิญญาณ');
      const pending = next.pending;
      requireCond(pending?.kind === 'spirit_encounter', 'สถานะวิญญาณไม่ถูกต้อง');
      requireCond(pending.playerId === playerId, 'ยังไม่ถึงตาคุณ');
      requireCond(next.spiritDrawPile.length > 0, 'กองวิญญาณว่าง — เลือกจากกองหน้าขึ้น');

      const drawn: SolstisSpiritId[] = [];
      // If only one remains, draw that one.
      const n = Math.min(2, next.spiritDrawPile.length);
      for (let i = 0; i < n; i++) drawn.push(next.spiritDrawPile.shift()!);

      if (drawn.length === 1) {
        next.phase = 'place_spirit';
        next.pending = {
          kind: 'place_spirit',
          playerId,
          spiritId: drawn[0]!,
          openSquareKeys: pending.openSquareKeys,
          alsoKeepEvil: drawn[0] === 'evil',
        };
        // If sole draw is evil with no normal — keep evil beside, skip place? Rule: keep both when evil+normal.
        if (drawn[0] === 'evil') {
          next.evilHolderId = playerId;
          next.pending = null;
          // Mark squares empty — no normal spirit to place.
          const s = seat(next, playerId);
          for (const key of pending.openSquareKeys) {
            if (!s.consumedSquares[key]) s.consumedSquares[key] = 'empty';
          }
          next.spiritEncounterUsedThisTurn = true;
          emit(next, `${s.name} ได้เฉพาะวิญญาณชั่วร้าย`);
          return checkSpiritOrFinish(next, playerId);
        }
        emit(next, 'จั่วได้วิญญาณ 1 ตน — เลือกตำแหน่งวาง');
        return next;
      }

      const hasEvil = drawn.includes('evil');
      if (hasEvil) {
        // Keep both: place the normal one, keep evil beside.
        const normal = drawn.find((d) => d !== 'evil')!;
        next.phase = 'place_spirit';
        next.pending = {
          kind: 'place_spirit',
          playerId,
          spiritId: normal,
          openSquareKeys: pending.openSquareKeys,
          alsoKeepEvil: true,
        };
        emit(next, 'จั่วได้วิญญาณชั่วร้าย — เก็บทั้งคู่ วางวิญญาณปกติ');
        return next;
      }

      next.phase = 'spirit_choose';
      next.pending = {
        kind: 'spirit_choose',
        playerId,
        drawn,
        openSquareKeys: pending.openSquareKeys,
      };
      emit(next, 'เลือกวิญญาณ 1 จาก 2 ที่จั่วได้');
      return next;
    }

    case 'spirit_take_face_up': {
      requireCond(next.phase === 'spirit_encounter', 'ไม่ได้อยู่ขั้นตอนพบวิญญาณ');
      const pending = next.pending;
      requireCond(pending?.kind === 'spirit_encounter', 'สถานะวิญญาณไม่ถูกต้อง');
      requireCond(pending.playerId === playerId, 'ยังไม่ถึงตาคุณ');
      const idx = next.spiritFaceUp.indexOf(action.spiritId);
      requireCond(idx >= 0, 'ไม่มีวิญญาณนี้ในกองหน้าขึ้น');
      next.spiritFaceUp.splice(idx, 1);
      next.phase = 'place_spirit';
      next.pending = {
        kind: 'place_spirit',
        playerId,
        spiritId: action.spiritId,
        openSquareKeys: pending.openSquareKeys,
        alsoKeepEvil: false,
      };
      emit(next, `${seat(next, playerId).name} เลือกวิญญาณจากกองหน้าขึ้น`);
      return next;
    }

    case 'spirit_keep': {
      requireCond(next.phase === 'spirit_choose', 'ไม่ได้อยู่ขั้นตอนเลือกวิญญาณ');
      const pending = next.pending;
      requireCond(pending?.kind === 'spirit_choose', 'สถานะเลือกวิญญาณไม่ถูกต้อง');
      requireCond(pending.playerId === playerId, 'ยังไม่ถึงตาคุณ');
      requireCond(pending.drawn.includes(action.spiritId), 'วิญญาณนี้ไม่อยู่ในที่จั่ว');
      const other = pending.drawn.find((d) => d !== action.spiritId)!;
      next.spiritFaceUp.push(other);
      next.phase = 'place_spirit';
      next.pending = {
        kind: 'place_spirit',
        playerId,
        spiritId: action.spiritId,
        openSquareKeys: pending.openSquareKeys,
        alsoKeepEvil: false,
      };
      emit(next, `${seat(next, playerId).name} เก็บวิญญาณ — อีกตนหงายข้างกอง`);
      return next;
    }

    case 'place_spirit': {
      requireCond(next.phase === 'place_spirit', 'ไม่ได้อยู่ขั้นตอนวางวิญญาณ');
      const pending = next.pending;
      requireCond(pending?.kind === 'place_spirit', 'สถานะวางวิญญาณไม่ถูกต้อง');
      requireCond(pending.playerId === playerId, 'ยังไม่ถึงตาคุณ');
      return placeSpiritOnSquare(
        next,
        playerId,
        pending.spiritId,
        action.squareKey,
        pending.alsoKeepEvil,
      );
    }

    case 'deer_play': {
      requireCond(next.phase === 'spirit_effect', 'ไม่ได้อยู่ขั้นตอนเอฟเฟกต์วิญญาณ');
      const pending = next.pending;
      requireCond(
        pending?.kind === 'spirit_effect' && pending.effect.type === 'deer',
        'ไม่ใช่เอฟเฟกต์กวาง',
      );
      requireCond(pending.playerId === playerId, 'ยังไม่ถึงตาคุณ');
      const s = seat(next, playerId);
      requireCond(s.hand.includes(action.tileId), 'ไม่มีกระเบื้องนี้ในมือ');
      const hi = s.hand.indexOf(action.tileId);
      s.hand.splice(hi, 1);
      syncHandCount(s);
      const result = placeLandTile(next, playerId, action.tileId);
      emit(next, `${s.name} วางกระเบื้องด้วยกวาง`);
      return afterLandPlacements(next, playerId, result.needsRainbowRelocate ? 1 : 0);
    }

    case 'beetle_take': {
      requireCond(next.phase === 'spirit_effect', 'ไม่ได้อยู่ขั้นตอนเอฟเฟกต์วิญญาณ');
      const pending = next.pending;
      requireCond(
        pending?.kind === 'spirit_effect' && pending.effect.type === 'beetle',
        'ไม่ใช่เอฟเฟกต์ด้วง',
      );
      requireCond(pending.playerId === playerId, 'ยังไม่ถึงตาคุณ');
      requireCond(
        pending.effect.eligibleStackIndexes.includes(action.displayIndex),
        'เลือกกระเบื้องไม่ถูกต้อง',
      );
      const taken = removeDisplayStack(next, action.displayIndex);
      const result = placeLandTile(next, playerId, taken);
      emit(next, `${seat(next, playerId).name} หยิบกระเบื้องด้วยด้วง`);
      return afterLandPlacements(next, playerId, result.needsRainbowRelocate ? 1 : 0);
    }

    case 'evil_cover': {
      requireCond(next.phase === 'end_evil_cover', 'ไม่ได้อยู่ขั้นตอนทับวิญญาณ');
      const pending = next.pending;
      requireCond(pending?.kind === 'end_evil_cover', 'สถานะทับวิญญาณไม่ถูกต้อง');
      requireCond(pending.chooserId === playerId, 'เฉพาะคู่แข่งเป็นผู้เลือก');
      const holder = seat(next, pending.holderId);
      requireCond(
        holder.placedSpirits.some((p) => p.spiritId === action.spiritId),
        'วิญญาณนี้ไม่อยู่บนพาโนรามา',
      );
      next.evilCoveredSpiritId = action.spiritId;
      emit(next, `วิญญาณชั่วร้ายทับ ${action.spiritId}`);
      return finalizeScores(next);
    }

    default:
      return reject('แอ็กชันไม่รู้จัก');
  }
}

export function getSolstisAwaitingPlayerIds(state: SolstisState): string[] {
  if (state.phase === 'game_over') return [];
  if (state.pending) {
    if (state.pending.kind === 'end_evil_cover') return [state.pending.chooserId];
    return [state.pending.playerId];
  }
  if (state.phase === 'turn') return [currentId(state)];
  return [currentId(state)];
}

/** Exported for tests. */
export const solstisTestUtils = {
  eligibleDisplayIndexes,
  validRainbowPositions,
  completedOpenSquares,
  placeLandTile,
  toGrid,
  playerCanCapture,
  shuffle,
};
