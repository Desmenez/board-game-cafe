import {
  SD_JEWEL_DEFS,
  SD_MAX_RESERVED,
  SD_MAX_TOKENS_IN_HAND,
  SD_PRIVILEGE_COUNT,
  SD_ROYAL_DEFS,
  SD_SPIRAL_ORDER,
  SD_TOKEN_SUPPLY,
  SD_TOKEN_COLORS,
  SPLENDOR_DUEL_MAX_PLAYERS,
  SPLENDOR_DUEL_MIN_PLAYERS,
  sdAssociateTargets,
  sdBonusCounts,
  sdCanPurchaseCard,
  sdCardDef,
  sdCheckVictory,
  sdColorPrestige,
  sdEmptyTokens,
  sdGoldCells,
  sdHasAnyLegalLineTake,
  sdIsValidLineTake,
  sdLineGivesPrivilege,
  sdMatchingBoardCells,
  sdPaymentCovers,
  sdRoyalSlotsFromCrowns,
  sdStealableColors,
  sdTokenTotal,
  sdTotalPrestige,
  type Player,
  type SdBoardCell,
  type SdCardLevel,
  type SdGemColor,
  type SdMotionMove,
  type SdPending,
  type SdSeat,
  type SdTokenColor,
  type SdVictoryKind,
  type SplendorDuelAction,
  type SplendorDuelState,
} from 'shared';
import { GameActionRejectedError } from '../../game-action-rejected.js';

const reject = (message: string): never => {
  throw new GameActionRejectedError(message);
};

function assertCond(cond: unknown, message: string): asserts cond {
  if (!cond) reject(message);
}

function shuffle<T>(arr: readonly T[], random: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

function cloneState(state: SplendorDuelState): SplendorDuelState {
  return structuredClone(state);
}

function emit(state: SplendorDuelState, message: string, moves: SdMotionMove[] = []) {
  state.eventSeq += 1;
  state.motionSeq += 1;
  state.lastEvent = message;
  state.history.push(message);
  state.motion = { seq: state.motionSeq, moves, message };
}

function seat(state: SplendorDuelState, id: string): SdSeat {
  const s = state.seats[id];
  assertCond(s, 'ไม่พบผู้เล่น');
  return s!;
}

function opponentId(state: SplendorDuelState, playerId: string): string {
  const other = state.playerOrder.find((id) => id !== playerId);
  assertCond(other, 'ไม่พบคู่ต่อสู้');
  return other!;
}

function emptyBoard(): SdBoardCell[][] {
  return Array.from({ length: 5 }, () => Array.from({ length: 5 }, () => null));
}

function buildTokenPool(): SdTokenColor[] {
  const pool: SdTokenColor[] = [];
  for (const color of SD_TOKEN_COLORS) {
    for (let i = 0; i < SD_TOKEN_SUPPLY[color]; i += 1) pool.push(color);
  }
  return pool;
}

function placeTokensOnBoard(
  tokens: SdTokenColor[],
  random: () => number,
): { board: SdBoardCell[][]; bag: SdTokenColor[] } {
  const board = emptyBoard();
  const shuffled = shuffle(tokens, random);
  for (let i = 0; i < SD_SPIRAL_ORDER.length; i += 1) {
    const { row, col } = SD_SPIRAL_ORDER[i]!;
    board[row]![col] = shuffled[i] ?? null;
  }
  return { board, bag: [] };
}

function refillBoardFromBag(state: SplendorDuelState, random: () => number) {
  const tokens = shuffle(state.bag, random);
  state.bag = [];
  let ti = 0;
  for (const { row, col } of SD_SPIRAL_ORDER) {
    if (ti >= tokens.length) break;
    if (state.board[row]![col] != null) continue;
    state.board[row]![col] = tokens[ti]!;
    ti += 1;
  }
  // Leftover (board full) stay in bag
  if (ti < tokens.length) state.bag = tokens.slice(ti);
}

export function grantPrivilege(state: SplendorDuelState, playerId: string) {
  const s = seat(state, playerId);
  if (s.privileges >= SD_PRIVILEGE_COUNT) return;
  if (state.privilegeSupply > 0) {
    state.privilegeSupply -= 1;
    s.privileges += 1;
    return;
  }
  const opp = seat(state, opponentId(state, playerId));
  if (opp.privileges > 0) {
    opp.privileges -= 1;
    s.privileges += 1;
  }
}

function returnPrivilege(state: SplendorDuelState, playerId: string) {
  const s = seat(state, playerId);
  assertCond(s.privileges > 0, 'ไม่มีสิทธิพิเศษ');
  s.privileges -= 1;
  state.privilegeSupply += 1;
}

function drawToPyramid(state: SplendorDuelState, level: SdCardLevel, index: number) {
  const row = state.pyramid[level];
  if (state.decks[level].length === 0) {
    row[index] = null;
    return;
  }
  row[index] = state.decks[level].shift()!;
}

function canReserve(state: SplendorDuelState, playerId: string): boolean {
  const s = seat(state, playerId);
  if (s.reserved.length >= SD_MAX_RESERVED) return false;
  if (sdGoldCells(state.board).length === 0) return false;
  const hasPyramidCard =
    state.pyramid[1].some(Boolean) ||
    state.pyramid[2].some(Boolean) ||
    state.pyramid[3].some(Boolean);
  const hasDeck =
    state.decks[1].length > 0 || state.decks[2].length > 0 || state.decks[3].length > 0;
  return hasPyramidCard || hasDeck;
}

function canPurchaseAny(state: SplendorDuelState, playerId: string): boolean {
  const s = seat(state, playerId);
  for (const level of [1, 2, 3] as const) {
    for (const id of state.pyramid[level]) {
      if (id && sdCanPurchaseCard(s, id)) return true;
    }
  }
  for (const id of s.reserved) {
    if (sdCanPurchaseCard(s, id)) return true;
  }
  return false;
}

export function sdCanMandatory(state: SplendorDuelState, playerId: string) {
  return {
    takeTokens: sdHasAnyLegalLineTake(state.board),
    reserve: canReserve(state, playerId),
    purchase: canPurchaseAny(state, playerId),
  };
}

function anyMandatory(state: SplendorDuelState, playerId: string): boolean {
  const m = sdCanMandatory(state, playerId);
  return m.takeTokens || m.reserve || m.purchase;
}

function enqueue(state: SplendorDuelState, item: Exclude<SdPending, null>) {
  state.pendingQueue.push(item);
}

function advancePending(state: SplendorDuelState) {
  while (true) {
    if (state.pending) return;
    const next = state.pendingQueue.shift() ?? null;
    if (!next) {
      finishAfterAbilities(state);
      return;
    }
    if (next.kind === 'steal') {
      const opp = seat(state, opponentId(state, next.playerId));
      const opts = sdStealableColors(opp);
      if (opts.length === 0) continue;
      if (opts.length === 1) {
        applySteal(state, next.playerId, opts[0]!);
        continue;
      }
      state.pending = next;
      state.phase = 'choose_steal';
      return;
    }
    if (next.kind === 'take_gem') {
      const cells = sdMatchingBoardCells(
        state.board,
        next.color as Exclude<SdTokenColor, 'gold'> | null,
      );
      if (cells.length === 0) continue;
      if (cells.length === 1 && !next.fromPrivilege) {
        takeBoardToken(state, next.playerId, cells[0]!.row, cells[0]!.col);
        continue;
      }
      state.pending = next;
      state.phase = 'choose_take_gem';
      return;
    }
    if (next.kind === 'associate') {
      const targets = sdAssociateTargets(seat(state, next.playerId));
      assertCond(targets.length > 0, 'ไม่มีการ์ดให้ Associate ทับ');
      state.pending = next;
      state.phase = 'choose_associate';
      return;
    }
    if (next.kind === 'royal') {
      if (state.royalsAvailable.length === 0 || next.remaining <= 0) continue;
      if (state.royalsAvailable.length === 1 && next.remaining === 1) {
        takeRoyal(state, next.playerId, state.royalsAvailable[0]!);
        continue;
      }
      state.pending = next;
      state.phase = 'choose_royal';
      return;
    }
    if (next.kind === 'discard') {
      state.pending = next;
      state.phase = 'discard';
      return;
    }
  }
}

function takeBoardToken(state: SplendorDuelState, playerId: string, row: number, col: number) {
  const cell = state.board[row]![col];
  assertCond(cell != null && cell !== 'gold', 'เลือกโทเคนบนกระดานไม่ถูกต้อง');
  state.board[row]![col] = null;
  seat(state, playerId).tokens[cell] += 1;
}

function applySteal(
  state: SplendorDuelState,
  playerId: string,
  color: Exclude<SdTokenColor, 'gold'>,
) {
  const opp = seat(state, opponentId(state, playerId));
  assertCond((opp.tokens[color] ?? 0) > 0, 'คู่ต่อสู้ไม่มีโทเคนสีนี้');
  opp.tokens[color] -= 1;
  seat(state, playerId).tokens[color] += 1;
}

function queueCardAbilities(state: SplendorDuelState, playerId: string, cardId: string) {
  const def = sdCardDef(cardId);
  for (const ability of def.abilities) {
    if (ability === 'extra_turn') {
      state.extraTurnPending = true;
    } else if (ability === 'privilege') {
      grantPrivilege(state, playerId);
    } else if (ability === 'steal') {
      enqueue(state, { kind: 'steal', playerId });
    } else if (ability === 'take_matching_gem') {
      // Printed bonus color (associate cards never have this ability in the catalog).
      const printed = def.bonus;
      if (printed && printed !== 'associate') {
        enqueue(state, {
          kind: 'take_gem',
          playerId,
          color: printed,
          fromPrivilege: false,
        });
      }
    }
  }
  if (def.bonus === 'associate') {
    enqueue(state, { kind: 'associate', playerId, cardId });
  }
}

function queueRoyalThresholds(state: SplendorDuelState, playerId: string) {
  const s = seat(state, playerId);
  const owed = sdRoyalSlotsFromCrowns(s.crowns) - s.royals.length;
  if (owed > 0 && state.royalsAvailable.length > 0) {
    enqueue(state, {
      kind: 'royal',
      playerId,
      remaining: Math.min(owed, state.royalsAvailable.length),
    });
  }
}

function takeRoyal(state: SplendorDuelState, playerId: string, royalId: string) {
  const idx = state.royalsAvailable.indexOf(royalId);
  assertCond(idx >= 0, 'ไม่พบการ์ดราชวงศ์นี้');
  state.royalsAvailable.splice(idx, 1);
  const s = seat(state, playerId);
  s.royals.push(royalId);
  const def = sdCardDef(royalId);
  emit(state, `${s.name} รับการ์ดราชวงศ์`, [{ kind: 'royal', playerId, cardId: royalId }]);
  for (const ability of def.abilities) {
    if (ability === 'extra_turn') state.extraTurnPending = true;
    else if (ability === 'privilege') grantPrivilege(state, playerId);
    else if (ability === 'steal') enqueue(state, { kind: 'steal', playerId });
  }
  // Decrement remaining if pending royal
  if (state.pending?.kind === 'royal') {
    state.pending.remaining -= 1;
    if (state.pending.remaining <= 0) state.pending = null;
    else if (state.royalsAvailable.length === 0) state.pending = null;
  }
}

function beginDiscardOrEnd(state: SplendorDuelState, playerId: string) {
  const s = seat(state, playerId);
  const total = sdTokenTotal(s.tokens);
  if (total > SD_MAX_TOKENS_IN_HAND) {
    enqueue(state, { kind: 'discard', playerId });
    state.pending = null;
    advancePending(state);
    return;
  }
  checkVictoryAndPass(state, playerId);
}

function finishAfterAbilities(state: SplendorDuelState) {
  // After ability/royal queue drains, discard then victory
  const playerId = state.currentPlayerId;
  beginDiscardOrEnd(state, playerId);
}

function checkVictoryAndPass(state: SplendorDuelState, playerId: string) {
  const s = seat(state, playerId);
  const kind = sdCheckVictory(s);
  if (kind) {
    endGame(state, playerId, kind);
    return;
  }
  if (state.extraTurnPending) {
    state.extraTurnPending = false;
    startTurn(state, playerId);
    emit(state, `${s.name} ได้เล่นอีกครั้ง`, [{ kind: 'extra_turn', playerId }]);
    return;
  }
  const next = opponentId(state, playerId);
  startTurn(state, next);
}

function endGame(state: SplendorDuelState, winnerId: string, kind: SdVictoryKind) {
  state.phase = 'game_over';
  state.pending = null;
  state.pendingQueue = [];
  state.victoryKind = kind;
  const reason =
    kind === 'crowns'
      ? 'ครบ 10 มงกุฎ'
      : kind === 'color_prestige'
        ? 'ครบ 10 คะแนนในสีเดียวกัน'
        : 'ครบ 20 คะแนนศักดิ์ศรี';
  state.result = { winners: [winnerId], reason };
  state.scores = state.playerOrder.map((id) => {
    const s = seat(state, id);
    return {
      playerId: id,
      name: s.name,
      prestige: sdTotalPrestige(s),
      crowns: s.crowns,
      colorPrestige: sdColorPrestige(s),
      victoryKind: id === winnerId ? kind : null,
    };
  });
  emit(state, `${seat(state, winnerId).name} ชนะ — ${reason}`, [
    { kind: 'victory', playerId: winnerId },
  ]);
}

function startTurn(state: SplendorDuelState, playerId: string) {
  state.currentPlayerId = playerId;
  state.phase = 'turn';
  state.turnStep = 'optional';
  state.privilegesBlockedThisTurn = false;
  state.replenishedThisTurn = false;
  state.pending = null;
  // If no mandatory possible and bag has tokens, player must replenish during optional
}

function afterMandatory(state: SplendorDuelState) {
  // Drain ability queue then discard/victory
  state.pending = null;
  advancePending(state);
}

// ============================================================
// Setup
// ============================================================

export function createSplendorDuelState(
  players: Player[],
  random: () => number = Math.random,
): SplendorDuelState {
  assertCond(
    players.length >= SPLENDOR_DUEL_MIN_PLAYERS && players.length <= SPLENDOR_DUEL_MAX_PLAYERS,
    'Splendor Duel ต้องมีผู้เล่น 2 คน',
  );

  const level1 = shuffle(
    SD_JEWEL_DEFS.filter((c) => c.level === 1).map((c) => c.id),
    random,
  );
  const level2 = shuffle(
    SD_JEWEL_DEFS.filter((c) => c.level === 2).map((c) => c.id),
    random,
  );
  const level3 = shuffle(
    SD_JEWEL_DEFS.filter((c) => c.level === 3).map((c) => c.id),
    random,
  );

  const pyramid = {
    3: level3.slice(0, 3) as (string | null)[],
    2: level2.slice(0, 4) as (string | null)[],
    1: level1.slice(0, 5) as (string | null)[],
  };
  const decks = {
    3: level3.slice(3),
    2: level2.slice(4),
    1: level1.slice(5),
  };

  const { board, bag } = placeTokensOnBoard(buildTokenPool(), random);
  const royalsAvailable = shuffle(
    SD_ROYAL_DEFS.map((c) => c.id),
    random,
  );

  const order = shuffle(
    players.map((p) => p.id),
    random,
  ) as [string, string];
  const seats: Record<string, SdSeat> = {};
  for (const p of players) {
    seats[p.id] = {
      id: p.id,
      name: p.name,
      tokens: sdEmptyTokens(),
      privileges: 0,
      purchased: [],
      reserved: [],
      royals: [],
      crowns: 0,
    };
  }

  // Second player gets 1 privilege
  const second = order[1]!;
  seats[second]!.privileges = 1;

  const state: SplendorDuelState = {
    phase: 'turn',
    turnStep: 'optional',
    playerOrder: order,
    seats,
    currentPlayerId: order[0]!,
    privilegesBlockedThisTurn: false,
    replenishedThisTurn: false,
    board,
    bag,
    pyramid,
    decks,
    royalsAvailable,
    privilegeSupply: SD_PRIVILEGE_COUNT - 1,
    pending: null,
    pendingQueue: [],
    crownsBeforePurchase: 0,
    extraTurnPending: false,
    victoryKind: null,
    result: null,
    scores: null,
    lastEvent: `${seats[order[0]!]!.name} เริ่มก่อน — ${seats[second]!.name} ได้สิทธิพิเศษ 1 อัน`,
    history: [],
    motion: null,
    eventSeq: 0,
    motionSeq: 0,
  };
  state.history.push(state.lastEvent);
  return state;
}

/** Test helper — same as create with injectable RNG. */
export function createSplendorDuelStateForTest(
  players: Player[],
  random?: () => number,
): SplendorDuelState {
  return createSplendorDuelState(players, random);
}

// ============================================================
// Actions
// ============================================================

export function applySplendorDuelAction(
  state: SplendorDuelState,
  playerId: string,
  action: SplendorDuelAction,
  random: () => number = Math.random,
): SplendorDuelState {
  assertCond(state.phase !== 'game_over', 'เกมจบแล้ว');
  const next = cloneState(state);

  // Pending resolutions
  if (next.pending) {
    handlePending(next, playerId, action);
    return next;
  }

  assertCond(next.phase === 'turn', 'ยังไม่ถึงเฟสเล่น');
  assertCond(next.currentPlayerId === playerId, 'ยังไม่ถึงตาคุณ');

  if (action.type === 'use_privilege') {
    assertCond(next.turnStep === 'optional', 'ใช้สิทธิพิเศษได้เฉพาะช่วงเริ่มเทิร์น');
    assertCond(!next.privilegesBlockedThisTurn, 'ใช้สิทธิพิเศษหลังเติมกระดานไม่ได้');
    assertCond(seat(next, playerId).privileges > 0, 'ไม่มีสิทธิพิเศษ');
    const cell = next.board[action.row]?.[action.col];
    assertCond(cell != null && cell !== 'gold', 'เลือกได้เฉพาะอัญมณีหรือไข่มุก');
    returnPrivilege(next, playerId);
    takeBoardToken(next, playerId, action.row, action.col);
    emit(next, `${seat(next, playerId).name} ใช้สิทธิพิเศษ`, [
      { kind: 'privilege', playerId, colors: [cell] },
    ]);
    return next;
  }

  if (action.type === 'replenish') {
    assertCond(next.turnStep === 'optional', 'เติมกระดานได้เฉพาะช่วงเริ่มเทิร์น');
    assertCond(!next.replenishedThisTurn, 'เติมกระดานได้เทิร์นละครั้ง');
    assertCond(next.bag.length > 0, 'ถุงว่าง — เติมกระดานไม่ได้');
    // If mandatory still possible, replenish is optional; always allowed when bag non-empty
    refillBoardFromBag(next, random);
    next.replenishedThisTurn = true;
    next.privilegesBlockedThisTurn = true;
    grantPrivilege(next, opponentId(next, playerId));
    emit(next, `${seat(next, playerId).name} เติมกระดาน`, [{ kind: 'replenish', playerId }]);
    return next;
  }

  // Mandatory actions — if none possible, must replenish first
  if (!anyMandatory(next, playerId)) {
    assertCond(
      next.bag.length > 0 && next.turnStep === 'optional' && !next.replenishedThisTurn,
      'ไม่สามารถทำการบังคับได้ — ต้องเติมกระดานก่อน',
    );
    reject('ไม่สามารถทำการบังคับได้ — ต้องเติมกระดานก่อน');
  }

  // Move to mandatory when taking a mandatory action
  if (action.type === 'take_tokens' || action.type === 'reserve' || action.type === 'purchase') {
    next.turnStep = 'mandatory';
  } else {
    reject('แอ็กชันไม่ถูกต้อง');
  }

  if (action.type === 'take_tokens') {
    assertCond(sdIsValidLineTake(next.board, action.cells), 'เลือกโทเคนเป็นเส้นไม่ถูกต้อง');
    const colors: SdTokenColor[] = [];
    for (const { row, col } of action.cells) {
      const cell = next.board[row]![col]!;
      colors.push(cell);
      next.board[row]![col] = null;
      seat(next, playerId).tokens[cell] += 1;
    }
    // Privilege check against pre-take board (original `state`)
    if (sdLineGivesPrivilege(state.board, action.cells)) {
      grantPrivilege(next, opponentId(next, playerId));
    }
    emit(next, `${seat(next, playerId).name} หยิบโทเคน`, [
      { kind: 'take_tokens', playerId, colors },
    ]);
    afterMandatory(next);
    return next;
  }

  if (action.type === 'reserve') {
    assertCond(canReserve(next, playerId), 'จองการ์ดไม่ได้');
    assertCond(next.board[action.goldRow]?.[action.goldCol] === 'gold', 'ต้องหยิบทองจากกระดาน');
    next.board[action.goldRow]![action.goldCol] = null;
    seat(next, playerId).tokens.gold += 1;

    let cardId: string | null = null;
    if (action.source === 'deck') {
      assertCond(next.decks[action.level].length > 0, 'กองการ์ดว่าง');
      cardId = next.decks[action.level].shift()!;
    } else {
      assertCond(
        action.index != null &&
          action.index >= 0 &&
          action.index < next.pyramid[action.level].length,
        'ตำแหน่งพีระมิดไม่ถูกต้อง',
      );
      cardId = next.pyramid[action.level][action.index!]!;
      assertCond(cardId, 'ช่องพีระมิดว่าง');
      drawToPyramid(next, action.level, action.index!);
    }
    seat(next, playerId).reserved.push(cardId!);
    emit(next, `${seat(next, playerId).name} จองการ์ด`, [{ kind: 'reserve', playerId }]);
    afterMandatory(next);
    return next;
  }

  if (action.type === 'purchase') {
    const purchase = action;
    const s = seat(next, playerId);
    let cardId: string | null = null;
    let fromReserved = false;
    let pyramidLevel: SdCardLevel | null = null;
    let pyramidIndex: number | null = null;

    if (purchase.source === 'reserved') {
      assertCond(purchase.cardId, 'ต้องระบุการ์ดที่จอง');
      const idx = s.reserved.indexOf(purchase.cardId!);
      assertCond(idx >= 0, 'ไม่พบการ์ดในที่จอง');
      cardId = purchase.cardId!;
      fromReserved = true;
      s.reserved.splice(idx, 1);
    } else {
      assertCond(purchase.level != null && purchase.index != null, 'ต้องระบุตำแหน่งพีระมิด');
      pyramidLevel = purchase.level!;
      pyramidIndex = purchase.index!;
      cardId = next.pyramid[pyramidLevel][pyramidIndex]!;
      assertCond(cardId, 'ช่องพีระมิดว่าง');
    }

    assertCond(sdCanPurchaseCard(s, cardId!), 'ซื้อการ์ดนี้ไม่ได้');
    const payment = sdPaymentCovers(s, cardId!, purchase.payment);
    assertCond(payment, 'จ่ายโทเคนไม่ถูกต้อง');
    for (const color of SD_TOKEN_COLORS) {
      const n = payment![color];
      if (n > 0) {
        s.tokens[color] -= n;
        for (let i = 0; i < n; i += 1) next.bag.push(color);
      }
    }

    if (!fromReserved && pyramidLevel != null && pyramidIndex != null) {
      drawToPyramid(next, pyramidLevel, pyramidIndex);
    }

    const def = sdCardDef(cardId!);
    next.crownsBeforePurchase = s.crowns;
    s.purchased.push({
      cardId: cardId!,
      associateColor: null,
      overlayOnCardId: null,
    });
    s.crowns += def.crowns;

    emit(next, `${s.name} ซื้อการ์ด`, [{ kind: 'purchase', playerId, cardId: cardId! }]);

    queueCardAbilities(next, playerId, cardId!);
    queueRoyalThresholds(next, playerId);
    afterMandatory(next);
    return next;
  }

  return reject('แอ็กชันไม่รู้จัก');
}

function handlePending(state: SplendorDuelState, playerId: string, action: SplendorDuelAction) {
  const pending = state.pending!;
  assertCond(pending.playerId === playerId, 'ยังไม่ถึงตาคุณ');

  if (pending.kind === 'associate') {
    assertCond(action.type === 'choose_associate', 'ต้องเลือกการ์ดสำหรับ Associate');
    const s = seat(state, playerId);
    const card = s.purchased.find((c) => c.cardId === pending.cardId);
    assertCond(card, 'ไม่พบการ์ด Associate');
    const target = s.purchased.find((c) => c.cardId === action.overlayOnCardId);
    assertCond(target, 'การ์ดเป้าหมายไม่ถูกต้อง');
    const targetDef = sdCardDef(target!.cardId);
    assertCond(
      targetDef.bonus !== null && targetDef.bonus !== 'associate',
      'ต้องทับการ์ดที่มีโบนัสสี',
    );
    // Official rules: Associate copies the color of the card it covers (no free choice).
    const color = targetDef.bonus;
    // Reject stale clients that still send a color field mismatched with the cover.
    const legacyColor = (action as { color?: SdGemColor }).color;
    if (legacyColor != null) {
      assertCond(legacyColor === color, 'สี Associate ต้องตรงกับโบนัสของการ์ดที่ทับ');
    }
    card!.associateColor = color;
    card!.overlayOnCardId = action.overlayOnCardId;
    state.pending = null;
    emit(state, `${s.name} กำหนดสี Associate เป็น ${color}`, [
      { kind: 'ability', playerId, cardId: pending.cardId },
    ]);
    advancePending(state);
    return;
  }

  if (pending.kind === 'steal') {
    assertCond(action.type === 'choose_steal', 'ต้องเลือกโทเคนที่จะขโมย');
    applySteal(state, playerId, action.color);
    state.pending = null;
    emit(state, `${seat(state, playerId).name} ขโมยโทเคน`, [
      { kind: 'ability', playerId, colors: [action.color] },
    ]);
    advancePending(state);
    return;
  }

  if (pending.kind === 'take_gem') {
    assertCond(action.type === 'choose_board_token', 'ต้องเลือกโทเคนบนกระดาน');
    const cell = state.board[action.row]?.[action.col];
    assertCond(cell != null && cell !== 'gold', 'เลือกโทเคนไม่ถูกต้อง');
    if (pending.color != null) {
      assertCond(cell === pending.color, 'ต้องเลือกสีที่ตรงกับการ์ด');
    }
    takeBoardToken(state, playerId, action.row, action.col);
    state.pending = null;
    emit(state, `${seat(state, playerId).name} หยิบโทเคนจากความสามารถ`, [
      { kind: 'ability', playerId, colors: [cell] },
    ]);
    advancePending(state);
    return;
  }

  if (pending.kind === 'royal') {
    assertCond(action.type === 'choose_royal', 'ต้องเลือกการ์ดราชวงศ์');
    takeRoyal(state, playerId, action.royalId);
    if (state.pending?.kind === 'royal' && state.pending.remaining > 0) {
      // still choosing
      if (state.royalsAvailable.length === 0) {
        state.pending = null;
        advancePending(state);
      }
      return;
    }
    state.pending = null;
    advancePending(state);
    return;
  }

  if (pending.kind === 'discard') {
    assertCond(action.type === 'discard_tokens', 'ต้องทิ้งโทเคนให้เหลือ 10');
    const s = seat(state, playerId);
    const discard = action.tokens;
    let removed = 0;
    for (const color of SD_TOKEN_COLORS) {
      const n = Math.max(0, Math.floor(discard[color] ?? 0));
      assertCond(n <= s.tokens[color], 'ทิ้งโทเคนเกินที่มี');
      s.tokens[color] -= n;
      for (let i = 0; i < n; i += 1) state.bag.push(color);
      removed += n;
    }
    const total = sdTokenTotal(s.tokens);
    assertCond(total === SD_MAX_TOKENS_IN_HAND, 'ต้องทิ้งจนเหลือโทเคนพอดี 10 อัน');
    assertCond(removed > 0, 'ต้องทิ้งโทเคน');
    state.pending = null;
    emit(state, `${s.name} ทิ้งโทเคนเหลือ 10`, [{ kind: 'discard', playerId }]);
    checkVictoryAndPass(state, playerId);
    return;
  }

  reject('สถานะค้างไม่รู้จัก');
}

export function awaitingSplendorDuelPlayerIds(state: SplendorDuelState): string[] {
  if (state.phase === 'game_over') return [];
  if (state.pending) return [state.pending.playerId];
  return [state.currentPlayerId];
}

export { sdBonusCounts, sdTotalPrestige, sdColorPrestige, sdCheckVictory };
