import {
  GAME_THUMBNAIL_BY_ID,
  SABOTEUR_GOAL_COORDS,
  SABOTEUR_ID,
  SABOTEUR_MAX_PLAYERS,
  SABOTEUR_MIN_PLAYERS,
  SABOTEUR_PATH_GEOMETRY,
  SABOTEUR_START,
  SABOTEUR_TITLE,
  SABOTEUR_TOTAL_ROUNDS,
  applyBaseRoundScoring,
  applyS2RoundScoring,
  assertSaboteurBasePathCounts,
  baseHandSize,
  canPlacePath,
  cellKey,
  createBaseGoldDeck,
  createBaseRoles,
  createDrawDeck,
  createGoalCards,
  createS2Roles,
  createStartCard,
  emptyStatus,
  finishBaseGoldPick,
  geometryForArt,
  goldReached as boardGoldReached,
  parseSaboteurLobbyOptions,
  reachableGoalKeys,
  resetSaboteurCardSeq,
  rotateStoneToConnect,
  shuffleInPlace,
  totalGold,
  validateSaboteurPlayerCount,
  type GameDefinition,
  type GameResult,
  type Player,
  type SaboteurAction,
  type SaboteurBoardTile,
  type SaboteurCardInstance,
  type SaboteurMotionMove,
  type SaboteurPlayerSeat,
  type SaboteurPlayerView,
  type SaboteurPublicPlayer,
  type SaboteurState,
  type SaboteurTool,
} from 'shared';
import { GameActionRejectedError } from '../../game-action-rejected.js';

assertSaboteurBasePathCounts();

const reject = (message: string): never => {
  throw new GameActionRejectedError(message);
};

function cloneState(state: SaboteurState): SaboteurState {
  return structuredClone(state);
}

function pushMotion(state: SaboteurState, moves: SaboteurMotionMove[]): void {
  state.eventSeq += 1;
  state.motion = { seq: state.eventSeq, moves };
}

function shuffleOrder(ids: readonly string[]): string[] {
  return shuffleInPlace([...ids]);
}

function takeFromHand(seat: SaboteurPlayerSeat, cardId: string): SaboteurCardInstance {
  const idx = seat.hand.findIndex((c) => c.id === cardId);
  if (idx < 0) reject('ไม่พบการ์ดในมือ');
  const [card] = seat.hand.splice(idx, 1);
  return card!;
}

function drawOne(state: SaboteurState, seat: SaboteurPlayerSeat): SaboteurCardInstance | null {
  if (state.drawPile.length === 0) return null;
  const card = state.drawPile.pop()!;
  seat.hand.push(card);
  return card;
}

function allHandsEmpty(state: SaboteurState): boolean {
  return state.playerOrder.every((id) => (state.players[id]?.hand.length ?? 0) === 0);
}

function advanceTurn(state: SaboteurState): void {
  if (state.phase !== 'playing') return;
  if (state.drawPile.length === 0 && allHandsEmpty(state)) {
    endRound(state, false, state.lastActorId);
    return;
  }
  const order = state.playerOrder;
  const start = order.indexOf(state.currentPlayerId);
  for (let step = 1; step <= order.length; step += 1) {
    const nextId = order[(start + step) % order.length]!;
    if ((state.players[nextId]?.hand.length ?? 0) > 0) {
      state.currentPlayerId = nextId;
      return;
    }
  }
  endRound(state, false, state.lastActorId);
}

function placeBoardGoals(state: SaboteurState): void {
  const goals = createGoalCards();
  SABOTEUR_GOAL_COORDS.forEach((coord, i) => {
    const card = goals[i]!;
    state.board[cellKey(coord.x, coord.y)] = {
      cardId: card.id,
      artId: card.artId,
      x: coord.x,
      y: coord.y,
      rotation: 0,
      tileKind: 'goal',
      goalType: card.goalType,
      faceUp: false,
    };
  });
}

function placeStart(state: SaboteurState): void {
  const start = createStartCard();
  state.board[cellKey(SABOTEUR_START.x, SABOTEUR_START.y)] = {
    cardId: start.id,
    artId: start.artId,
    x: SABOTEUR_START.x,
    y: SABOTEUR_START.y,
    rotation: 0,
    tileKind: 'start',
    faceUp: true,
    hasLadder: true,
  };
}

function dealRound(state: SaboteurState, starterId: string): void {
  resetSaboteurCardSeq(1);
  state.board = {};
  state.discardPile = [];
  state.removedPile = [];
  state.pendingReveal = null;
  state.privatePeek = null;
  state.roundAcks = [];
  state.goldDraftPile = [];
  state.goldDraftCurrentId = null;
  state.goldDraftMinerOrder = [];
  state.theftQueue = [];
  state.theftCurrentId = null;
  state.phase = 'playing';
  state.currentPlayerId = starterId;
  state.lastActorId = null;
  state.nextTheftOrder = 1;

  for (const id of state.playerOrder) {
    const seat = state.players[id]!;
    seat.hand = [];
    seat.status = emptyStatus();
    seat.inspectedRoles = {};
    seat.mapPeeks = {};
  }

  placeStart(state);
  placeBoardGoals(state);

  const deck = createDrawDeck(state.edition);
  if (state.edition === 'saboteur2') {
    state.removedPile = deck.splice(deck.length - 10, 10);
  }
  state.drawPile = deck;

  const handSize = state.edition === 'saboteur2' ? 6 : baseHandSize(state.playerOrder.length);
  for (const id of state.playerOrder) {
    const seat = state.players[id]!;
    for (let i = 0; i < handSize; i += 1) drawOne(state, seat);
  }

  if (state.edition === 'base') {
    const { dealt, unused } = createBaseRoles(state.playerOrder.length);
    state.unusedRoles = unused;
    state.playerOrder.forEach((id, i) => {
      state.players[id]!.role = dealt[i]!;
    });
    if (state.roundNumber === 1) {
      state.goldDeck = createBaseGoldDeck();
    }
  } else {
    const { dealt, unused } = createS2Roles(state.playerOrder.length);
    state.unusedRoles = unused;
    state.playerOrder.forEach((id, i) => {
      state.players[id]!.role = dealt[i]!;
    });
  }

  const starter = state.players[starterId]!;
  state.lastEvent = `รอบ ${state.roundNumber}/${state.totalRounds} — ${starter.name} เริ่มก่อน`;
  state.eventSeq += 1;
}

function setup(players: Player[], options?: unknown): SaboteurState {
  const lobby = parseSaboteurLobbyOptions(options);
  const check = validateSaboteurPlayerCount(lobby.edition, players.length);
  if (!check.ok) throw new Error(check.reason);

  const playerOrder = shuffleOrder(players.map((p) => p.id));
  const seats: Record<string, SaboteurPlayerSeat> = {};
  for (const p of players) {
    seats[p.id] = {
      id: p.id,
      name: p.name,
      hand: [],
      role: null,
      goldCards: [],
      goldNuggets: 0,
      status: emptyStatus(),
      inspectedRoles: {},
      mapPeeks: {},
    };
  }

  const state: SaboteurState = {
    phase: 'playing',
    edition: lobby.edition,
    roundNumber: 1,
    totalRounds: SABOTEUR_TOTAL_ROUNDS,
    playerOrder,
    players: seats,
    currentPlayerId: playerOrder[0]!,
    lastActorId: null,
    board: {},
    drawPile: [],
    discardPile: [],
    removedPile: [],
    unusedRoles: [],
    goldDeck: [],
    goldDraftPile: [],
    goldDraftCurrentId: null,
    goldDraftMinerOrder: [],
    theftQueue: [],
    theftCurrentId: null,
    roundSummaries: [],
    roundAcks: [],
    pendingReveal: null,
    privatePeek: null,
    lastEvent: '',
    result: null,
    eventSeq: 0,
    motion: null,
    nextTheftOrder: 1,
  };

  dealRound(state, playerOrder[0]!);
  return state;
}

function afterPlayDraw(
  state: SaboteurState,
  seat: SaboteurPlayerSeat,
  opts?: { drawTarget?: SaboteurPlayerSeat; skipDraw?: boolean },
): void {
  state.lastActorId = seat.id;
  if (!opts?.skipDraw) {
    const target = opts?.drawTarget ?? seat;
    drawOne(state, target);
  }
  // Check gold reached
  if (boardGoldReached(state.board)) {
    endRound(state, true, seat.id);
    return;
  }
  if (state.drawPile.length === 0 && allHandsEmpty(state)) {
    endRound(state, false, seat.id);
    return;
  }
  advanceTurn(state);
}

function revealGoal(
  state: SaboteurState,
  x: number,
  y: number,
  fromX: number,
  fromY: number,
): void {
  const key = cellKey(x, y);
  const tile = state.board[key];
  if (!tile || tile.tileKind !== 'goal' || tile.faceUp) return;

  tile.faceUp = true;
  if (tile.goalType === 'stone') {
    // Edge from path into goal
    const dx = x - fromX;
    const dy = y - fromY;
    let into: 'N' | 'E' | 'S' | 'W' = 'W';
    if (dx === 1) into = 'W';
    else if (dx === -1) into = 'E';
    else if (dy === 1) into = 'N';
    else if (dy === -1) into = 'S';
    tile.rotation = rotateStoneToConnect(tile.artId, into);
  }
  state.pendingReveal = { x, y, goalType: tile.goalType ?? 'stone' };
  pushMotion(state, [{ kind: 'reveal-goal', x, y, goalType: tile.goalType }]);
}

function endRound(
  state: SaboteurState,
  goldReachedFlag: boolean,
  connectorId: string | null,
): void {
  let summary;
  if (state.edition === 'base') {
    summary = applyBaseRoundScoring(state, goldReachedFlag, connectorId);
    if (state.phase === 'gold_draft') {
      state.roundSummaries.push(summary);
      state.lastEvent = summary.winnersLabel;
      return;
    }
  } else {
    summary = applyS2RoundScoring(state, goldReachedFlag, connectorId);
    if (state.phase === 'theft_resolve') {
      state.roundSummaries.push(summary);
      state.lastEvent = summary.winnersLabel;
      return;
    }
  }
  state.roundSummaries.push(summary);
  state.phase = 'round_end';
  state.roundAcks = [];
  state.lastEvent = summary.winnersLabel;
  pushMotion(state, [{ kind: 'round-end', round: state.roundNumber }]);
}

function startNextRoundOrEnd(state: SaboteurState): void {
  if (state.roundNumber >= state.totalRounds) {
    finishGame(state);
    return;
  }
  state.roundNumber += 1;
  // Clockwise of last actor
  let starter = state.playerOrder[0]!;
  if (state.lastActorId) {
    const idx = state.playerOrder.indexOf(state.lastActorId);
    starter = state.playerOrder[(idx + 1) % state.playerOrder.length]!;
  }
  dealRound(state, starter);
  pushMotion(state, [{ kind: 'new-round', round: state.roundNumber }]);
}

function finishGame(state: SaboteurState): void {
  state.phase = 'game_over';
  const scores = state.playerOrder.map((id) => ({
    id,
    name: state.players[id]!.name,
    gold: totalGold(state.players[id]!, state.edition),
  }));
  const best = Math.max(...scores.map((s) => s.gold));
  const winners = scores.filter((s) => s.gold === best).map((s) => s.id);
  const names = winners.map((id) => state.players[id]!.name).join(', ');
  state.result = {
    winners,
    reason:
      winners.length > 1 ? `เสมอกันที่ ${best} ทอง — ${names}` : `${names} ชนะด้วย ${best} ทอง`,
  };
  state.lastEvent = `เกมจบ — ${state.result.reason}`;
  pushMotion(state, [{ kind: 'game-over' }]);
}

function requireTurn(state: SaboteurState, playerId: string): SaboteurPlayerSeat {
  if (state.phase !== 'playing') reject('ไม่ได้อยู่ในตาเล่น');
  if (state.currentPlayerId !== playerId) reject('ยังไม่ถึงตาคุณ');
  const seat = state.players[playerId];
  if (!seat) reject('ไม่พบผู้เล่น');
  if (seat.hand.length === 0) reject('มือว่าง — ข้ามตา');
  return seat;
}

function hasBroken(seat: SaboteurPlayerSeat): boolean {
  return seat.status.brokenTools.length > 0;
}

function onAction(state: SaboteurState, playerId: string, action: SaboteurAction): SaboteurState {
  const next = cloneState(state);

  if (action.type === 'ack-peek') {
    if (next.privatePeek?.playerId !== playerId) reject('ไม่มีข้อมูลให้ดู');
    next.privatePeek = null;
    return next;
  }

  if (action.type === 'pick-gold') {
    if (next.phase !== 'gold_draft') reject('ไม่ได้อยู่ในขั้นเลือกทอง');
    if (next.goldDraftCurrentId !== playerId) reject('ยังไม่ถึงตาเลือกทอง');
    finishBaseGoldPick(next, playerId, action.cardId);
    if (!next.goldDraftCurrentId) {
      next.phase = 'round_end';
      next.roundAcks = [];
    }
    next.eventSeq += 1;
    return next;
  }

  if (action.type === 'theft-steal') {
    if (next.phase !== 'theft_resolve') reject('ไม่ได้อยู่ในขั้นขโมย');
    if (next.theftCurrentId !== playerId) reject('ยังไม่ถึงตาขโมย');
    const thief = next.players[playerId]!;
    const victims = next.playerOrder.filter(
      (id) => id !== playerId && (next.players[id]?.goldNuggets ?? 0) >= 1,
    );
    if (victims.length > 0) {
      const target = next.players[action.targetId];
      if (!target || action.targetId === playerId || target.goldNuggets < 1) {
        reject('เป้าไม่ถูกต้อง');
      }
      target.goldNuggets -= 1;
      thief.goldNuggets += 1;
      next.lastEvent = `${thief.name} ขโมยทองจาก ${target.name}`;
    } else {
      next.lastEvent = `${thief.name} ขโมยไม่ได้ (ไม่มีเป้า)`;
    }
    thief.status.hasTheft = false;
    thief.status.theftOrder = null;
    next.theftQueue = next.theftQueue.filter((id) => id !== playerId);
    next.theftCurrentId = next.theftQueue[0] ?? null;
    if (!next.theftCurrentId) {
      next.phase = 'round_end';
      next.roundAcks = [];
    }
    next.eventSeq += 1;
    return next;
  }

  if (action.type === 'ack-round') {
    if (next.phase !== 'round_end') reject('ยังไม่จบรอบ');
    if (!next.roundAcks.includes(playerId)) next.roundAcks.push(playerId);
    if (next.roundAcks.length >= next.playerOrder.length) {
      startNextRoundOrEnd(next);
    }
    return next;
  }

  const seat = requireTurn(next, playerId);

  switch (action.type) {
    case 'play-path': {
      if (hasBroken(seat) || (next.edition === 'saboteur2' && seat.status.trapped)) {
        reject('เครื่องมือพังหรือติดคุก — วางทางไม่ได้');
      }
      const card = takeFromHand(seat, action.cardId);
      if (card.kind !== 'path') reject('ไม่ใช่ไพ่ทาง');
      if (action.rotation !== 0 && action.rotation !== 180) reject('หมุนได้แค่ 0° หรือ 180°');
      const check = canPlacePath(next.board, action.x, action.y, card.artId, action.rotation);
      if (!check.ok) {
        seat.hand.push(card);
        reject(check.reason);
      }
      const geo = geometryForArt(card.artId, action.rotation)!;
      const tile: SaboteurBoardTile = {
        cardId: card.id,
        artId: card.artId,
        x: action.x,
        y: action.y,
        rotation: action.rotation,
        tileKind: 'path',
        faceUp: true,
        door: geo.door,
        hasLadder: geo.hasLadder,
        hasCrystal: geo.hasCrystal,
      };
      next.board[cellKey(action.x, action.y)] = tile;
      next.discardPile.push(card); // path stays on board; don't discard art — keep card ref on tile only
      next.discardPile.pop();

      // Reveal goals
      for (const edge of geo.edges) {
        const dx = edge === 'E' ? 1 : edge === 'W' ? -1 : 0;
        const dy = edge === 'S' ? 1 : edge === 'N' ? -1 : 0;
        const gx = action.x + dx;
        const gy = action.y + dy;
        const gTile = next.board[cellKey(gx, gy)];
        if (gTile?.tileKind === 'goal' && !gTile.faceUp) {
          // Must be connected via network — check reachability after place
          const { goldKeys, stoneKeys, reachableKeys } = reachableGoalKeys(
            next.board,
            'ignore_doors',
          );
          if (reachableKeys.has(cellKey(gx, gy))) {
            revealGoal(next, gx, gy, action.x, action.y);
            if (gTile.goalType === 'gold') {
              next.lastEvent = `${seat.name} ขุดเจอทอง!`;
              afterPlayDraw(next, seat);
              // endRound called inside if gold face-up reached
              if (boardGoldReached(next.board) && next.phase === 'playing') {
                endRound(next, true, seat.id);
              }
              return next;
            }
          }
          void goldKeys;
          void stoneKeys;
        }
      }

      next.lastEvent = `${seat.name} วางไพ่ทาง`;
      pushMotion(next, [{ kind: 'place-path', x: action.x, y: action.y, artId: card.artId }]);
      afterPlayDraw(next, seat);
      return next;
    }
    case 'play-broken-tool': {
      const card = takeFromHand(seat, action.cardId);
      if (card.actionType !== 'broken_tool') reject('ไม่ใช่ไพ่ทำลายเครื่องมือ');
      const tool = action.tool;
      if (!card.tools?.includes(tool)) reject('เครื่องมือไม่ตรงการ์ด');
      const target = next.players[action.targetId];
      if (!target) reject('ไม่พบเป้า');
      if (target.status.brokenTools.includes(tool)) reject('เป้าพังเครื่องมือนี้แล้ว');
      target.status.brokenTools.push(tool);
      next.discardPile.push(card);
      next.lastEvent = `${seat.name} ทำลาย${tool}ของ ${target.name}`;
      afterPlayDraw(next, seat);
      return next;
    }
    case 'play-repair': {
      const card = takeFromHand(seat, action.cardId);
      if (card.actionType !== 'repair' && card.actionType !== 'dual_repair') {
        reject('ไม่ใช่ไพ่ซ่อม');
      }
      const tool = action.tool;
      if (!card.tools?.includes(tool)) reject('เครื่องมือไม่ตรงการ์ด');
      const target = next.players[action.targetId];
      if (!target) reject('ไม่พบเป้า');
      if (!target.status.brokenTools.includes(tool)) reject('เป้าไม่ได้พังเครื่องมือนี้');
      target.status.brokenTools = target.status.brokenTools.filter((t) => t !== tool);
      next.discardPile.push(card);
      next.lastEvent = `${seat.name} ซ่อม${tool}ให้ ${target.name}`;
      afterPlayDraw(next, seat);
      return next;
    }
    case 'play-rockfall': {
      const card = takeFromHand(seat, action.cardId);
      if (card.actionType !== 'rockfall') reject('ไม่ใช่ไพ่ถล่ม');
      const key = cellKey(action.x, action.y);
      const tile = next.board[key];
      if (!tile || tile.tileKind !== 'path') reject('ถล่มได้เฉพาะไพ่ทาง');
      delete next.board[key];
      next.discardPile.push(card);
      next.lastEvent = `${seat.name} ถล่มทางที่ (${action.x},${action.y})`;
      afterPlayDraw(next, seat);
      return next;
    }
    case 'play-map': {
      const card = takeFromHand(seat, action.cardId);
      if (card.actionType !== 'map') reject('ไม่ใช่ไพ่แผนที่');
      const tile = next.board[cellKey(action.x, action.y)];
      if (!tile || tile.tileKind !== 'goal' || tile.faceUp) reject('ต้องเลือกโกลที่คว่ำ');
      const goalType = tile.goalType ?? 'stone';
      seat.mapPeeks[cellKey(action.x, action.y)] = goalType;
      next.privatePeek = {
        playerId,
        kind: 'map',
        goalKey: cellKey(action.x, action.y),
        goalType,
      };
      next.discardPile.push(card);
      next.lastEvent = `${seat.name} ใช้แผนที่`;
      afterPlayDraw(next, seat);
      return next;
    }
    case 'play-theft': {
      if (next.edition !== 'saboteur2') reject('เฉพาะ Saboteur 2');
      const card = takeFromHand(seat, action.cardId);
      if (card.actionType !== 'theft') reject('ไม่ใช่ไพ่ขโมย');
      if (seat.status.hasTheft) reject('มีไพ่ขโมยอยู่แล้ว');
      seat.status.hasTheft = true;
      seat.status.theftOrder = next.nextTheftOrder++;
      next.discardPile.push(card);
      next.lastEvent = `${seat.name} วางไพ่ขโมย`;
      afterPlayDraw(next, seat);
      return next;
    }
    case 'play-hands-off': {
      if (next.edition !== 'saboteur2') reject('เฉพาะ Saboteur 2');
      const card = takeFromHand(seat, action.cardId);
      if (card.actionType !== 'hands_off') reject('ไม่ใช่ไพ่ออกมือ');
      const target = next.players[action.targetId];
      if (!target?.status.hasTheft) reject('เป้าไม่มีไพ่ขโมย');
      target.status.hasTheft = false;
      target.status.theftOrder = null;
      next.discardPile.push(card);
      next.lastEvent = `${seat.name} เอาไพ่ขโมยออกจาก ${target.name}`;
      afterPlayDraw(next, seat);
      return next;
    }
    case 'play-trapped': {
      if (next.edition !== 'saboteur2') reject('เฉพาะ Saboteur 2');
      const card = takeFromHand(seat, action.cardId);
      if (card.actionType !== 'trapped') reject('ไม่ใช่ไพ่ติดคุก');
      if (action.targetId === playerId) reject('ติดคุกคนอื่นเท่านั้น');
      const target = next.players[action.targetId];
      if (!target) reject('ไม่พบเป้า');
      if (target.status.trapped) reject('ติดคุกอยู่แล้ว');
      target.status.trapped = true;
      next.discardPile.push(card);
      next.lastEvent = `${seat.name} ขัง ${target.name}`;
      afterPlayDraw(next, seat);
      return next;
    }
    case 'play-freedom': {
      if (next.edition !== 'saboteur2') reject('เฉพาะ Saboteur 2');
      const card = takeFromHand(seat, action.cardId);
      if (card.actionType !== 'freedom') reject('ไม่ใช่ไพ่ปลดปล่อย');
      const target = next.players[action.targetId];
      if (!target?.status.trapped) reject('เป้าไม่ได้ติดคุก');
      target.status.trapped = false;
      next.discardPile.push(card);
      next.lastEvent = `${seat.name} ปลดปล่อย ${target.name}`;
      afterPlayDraw(next, seat);
      return next;
    }
    case 'play-inspection': {
      if (next.edition !== 'saboteur2') reject('เฉพาะ Saboteur 2');
      const card = takeFromHand(seat, action.cardId);
      if (card.actionType !== 'inspection') reject('ไม่ใช่ไพ่ส่องบท');
      if (action.targetId === playerId) reject('ส่องคนอื่นเท่านั้น');
      const target = next.players[action.targetId];
      const seenRole = target?.role;
      if (!target || !seenRole) return reject('ไม่พบบท');
      seat.inspectedRoles[action.targetId] = seenRole;
      next.privatePeek = {
        playerId,
        kind: 'inspection',
        targetId: action.targetId,
        role: seenRole,
      };
      next.discardPile.push(card);
      next.lastEvent = `${seat.name} ส่องบทบาท`;
      afterPlayDraw(next, seat);
      return next;
    }
    case 'play-change-hats': {
      if (next.edition !== 'saboteur2') reject('เฉพาะ Saboteur 2');
      const card = takeFromHand(seat, action.cardId);
      if (card.actionType !== 'change_hats') reject('ไม่ใช่ไพ่เปลี่ยนหมวก');
      const target = next.players[action.targetId];
      const oldRole = target?.role;
      if (!target || !oldRole) return reject('ไม่พบเป้า');
      if (next.unusedRoles.length === 0) return reject('ไม่มีบทเหลือ');
      const newRole = next.unusedRoles.shift()!;
      next.unusedRoles.push(oldRole);
      target.role = newRole;
      // Invalidate prior Inspection snapshots — do not leak the new role.
      for (const id of next.playerOrder) {
        delete next.players[id]!.inspectedRoles[action.targetId];
      }
      next.discardPile.push(card);
      next.lastEvent = `${seat.name} เปลี่ยนหมวกให้ ${target.name}`;
      afterPlayDraw(next, seat);
      return next;
    }
    case 'play-swap-hands': {
      if (next.edition !== 'saboteur2') reject('เฉพาะ Saboteur 2');
      const card = takeFromHand(seat, action.cardId);
      if (card.actionType !== 'swap_hands') reject('ไม่ใช่ไพ่สลับมือ');
      if (action.targetId === playerId) reject('สลับกับคนอื่น');
      const target = next.players[action.targetId];
      if (!target) reject('ไม่พบเป้า');
      const myHand = seat.hand;
      seat.hand = target.hand;
      target.hand = myHand;
      next.discardPile.push(card);
      next.lastEvent = `${seat.name} สลับมือกับ ${target.name}`;
      afterPlayDraw(next, seat, { drawTarget: target });
      return next;
    }
    case 'discard-fix-status': {
      if (next.edition !== 'saboteur2') reject('เฉพาะ Saboteur 2');
      if (action.cardIds.length !== 2) reject('ต้องทิ้ง 2 ใบ');
      for (const id of action.cardIds) takeFromHand(seat, id);
      const st = action.status;
      if (st === 'trapped') {
        if (!seat.status.trapped) reject('คุณไม่ได้ติดคุก');
        seat.status.trapped = false;
      } else if (st === 'theft') {
        if (!seat.status.hasTheft) reject('คุณไม่มีไพ่ขโมย');
        seat.status.hasTheft = false;
        seat.status.theftOrder = null;
      } else {
        const tool = st as SaboteurTool;
        if (!seat.status.brokenTools.includes(tool)) reject('ไม่ได้พังเครื่องมือนี้');
        seat.status.brokenTools = seat.status.brokenTools.filter((t) => t !== tool);
      }
      next.lastEvent = `${seat.name} ทิ้ง 2 ใบเพื่อแก้สถานะ`;
      afterPlayDraw(next, seat);
      return next;
    }
    case 'pass': {
      const maxPass = next.edition === 'saboteur2' ? 3 : 1;
      const minPass = 1;
      if (action.cardIds.length < minPass || action.cardIds.length > maxPass) {
        reject(`ทิ้งได้ ${minPass}–${maxPass} ใบ`);
      }
      for (const id of action.cardIds) {
        takeFromHand(seat, id);
        // face-down discard — still goes to discard but hidden in view
      }
      const n = action.cardIds.length;
      for (let i = 0; i < n; i += 1) drawOne(next, seat);
      next.lastActorId = seat.id;
      next.lastEvent = `${seat.name} ผ่าน (ทิ้ง ${n} ใบ)`;
      if (boardGoldReached(next.board)) {
        endRound(next, true, seat.id);
        return next;
      }
      if (next.drawPile.length === 0 && allHandsEmpty(next)) {
        endRound(next, false, seat.id);
        return next;
      }
      advanceTurn(next);
      next.eventSeq += 1;
      return next;
    }
    default:
      return reject('แอ็กชันไม่รู้จัก');
  }
}

function getPlayerView(state: SaboteurState, playerId: string): SaboteurPlayerView {
  const me = state.players[playerId];
  const rolesRevealed =
    state.phase === 'round_end' ||
    state.phase === 'game_over' ||
    state.phase === 'gold_draft' ||
    state.phase === 'theft_resolve';

  const players: SaboteurPublicPlayer[] = state.playerOrder.map((id) => {
    const seat = state.players[id]!;
    const inspectedSnapshot = me?.inspectedRoles[id];
    let role = null as typeof seat.role;
    if (id === playerId || rolesRevealed) {
      role = seat.role;
    } else if (inspectedSnapshot != null) {
      role = inspectedSnapshot;
    }
    const goldHidden = state.phase !== 'game_over';
    return {
      id,
      name: seat.name,
      handCount: seat.hand.length,
      status: { ...seat.status, brokenTools: [...seat.status.brokenTools] },
      role,
      goldNuggets: goldHidden ? null : seat.goldNuggets,
      hasGold: seat.goldNuggets > 0,
      goldCardCount: seat.goldCards.length,
    };
  });

  const board = Object.values(state.board).map((tile) => {
    if (tile.tileKind === 'goal' && !tile.faceUp) {
      const peeked = me?.mapPeeks[cellKey(tile.x, tile.y)];
      return {
        ...tile,
        artId: peeked ? tile.artId : 'goal-back',
        goalType: peeked ?? undefined,
        // Keep faceUp false; client uses peek overlay for owner
      };
    }
    return { ...tile };
  });

  const awaiting = getAwaitingPlayerIds(state);
  const canAct = awaiting.includes(playerId);

  return {
    phase: state.phase,
    edition: state.edition,
    roundNumber: state.roundNumber,
    totalRounds: state.totalRounds,
    playerOrder: [...state.playerOrder],
    players,
    currentPlayerId: state.currentPlayerId,
    myId: playerId,
    myHand: me ? [...me.hand] : [],
    myRole: me?.role ?? null,
    myGoldCards: me ? [...me.goldCards] : [],
    myGoldNuggets: me?.goldNuggets ?? 0,
    myMapPeeks: me ? { ...me.mapPeeks } : {},
    myInspectedRoles: me ? { ...me.inspectedRoles } : {},
    board,
    drawCount: state.drawPile.length,
    discardCount: state.discardPile.length,
    removedCount: state.removedPile.length,
    canAct,
    isMyTurn: canAct,
    goldDraftPileCount: state.goldDraftPile.length,
    goldDraftCards:
      state.phase === 'gold_draft' && state.goldDraftCurrentId === playerId
        ? state.goldDraftPile.map((c) => ({ ...c }))
        : [],
    goldDraftCurrentId: state.goldDraftCurrentId,
    theftCurrentId: state.theftCurrentId,
    theftQueue: [...state.theftQueue],
    roundSummaries: state.roundSummaries,
    roundAcks: [...state.roundAcks],
    pendingReveal: state.pendingReveal,
    privatePeek: state.privatePeek?.playerId === playerId ? state.privatePeek : null,
    lastEvent: state.lastEvent,
    result: state.result,
    eventSeq: state.eventSeq,
    motion: state.motion,
    awaitingPlayerIds: awaiting,
  };
}

function getAwaitingPlayerIds(state: SaboteurState): string[] {
  if (state.phase === 'playing') {
    const cur = state.players[state.currentPlayerId];
    if (cur && cur.hand.length > 0) return [state.currentPlayerId];
    return [];
  }
  if (state.phase === 'gold_draft' && state.goldDraftCurrentId) {
    return [state.goldDraftCurrentId];
  }
  if (state.phase === 'theft_resolve' && state.theftCurrentId) {
    return [state.theftCurrentId];
  }
  if (state.phase === 'round_end') {
    return state.playerOrder.filter((id) => !state.roundAcks.includes(id));
  }
  return [];
}

function isGameOver(state: SaboteurState): GameResult | null {
  return state.phase === 'game_over' ? state.result : null;
}

export const saboteur: GameDefinition<SaboteurState, SaboteurAction> = {
  id: SABOTEUR_ID,
  name: SABOTEUR_TITLE,
  description: 'ขุดเหมืองหาทอง — ระวังซาโบเตอร์! รองรับภาคหลัก (3–10) และ Saboteur 2 (2–12)',
  minPlayers: SABOTEUR_MIN_PLAYERS,
  maxPlayers: SABOTEUR_MAX_PLAYERS,
  thumbnail: GAME_THUMBNAIL_BY_ID[SABOTEUR_ID] ?? '',
  setup,
  onAction,
  getPlayerView,
  isGameOver,
  getAwaitingPlayerIds,
};

// Re-export geometry for tests
export { SABOTEUR_PATH_GEOMETRY };
