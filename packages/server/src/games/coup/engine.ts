import {
  COUP_ACTION_LABEL_TH,
  COUP_REACTION_WINDOW_MS,
  COUP_ROLE_LABEL_TH,
  GAME_THUMBNAIL_BY_ID,
  coupClaimRoleForAction,
  coupHiddenCardId,
  parseCoupLobbyOptions,
  type CoupAction,
  type CoupActionKind,
  type CoupArtVariant,
  type CoupCard,
  type CoupHiddenCard,
  type CoupPlayerState,
  type CoupPlayerView,
  type CoupRole,
  type CoupState,
  type CoupTurn,
  type CoupTurnStep,
  type CoupViewCard,
  type GameDefinition,
  type GameResult,
  type Player,
} from 'shared';
import { GameActionRejectedError } from '../../game-action-rejected.js';

const COVER = GAME_THUMBNAIL_BY_ID.coup ?? '';

const BASE_ROLES: CoupRole[] = ['duke', 'assassin', 'captain', 'ambassador', 'contessa'];
const INQ_ROLES: CoupRole[] = ['duke', 'assassin', 'captain', 'inquisitor', 'contessa'];

function reject(msg: string): never {
  throw new GameActionRejectedError(msg);
}

function shuffle<T>(arr: readonly T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

function cloneState(state: CoupState): CoupState {
  return structuredClone(state);
}

function mintCard(state: CoupState, role: CoupRole, artVariant: CoupArtVariant): CoupCard {
  const id = `coup-card-${state.nextCardSeq}`;
  state.nextCardSeq += 1;
  return { id, role, artVariant };
}

function buildDeck(state: CoupState, inquisitor: boolean): CoupCard[] {
  const roles = inquisitor ? INQ_ROLES : BASE_ROLES;
  const deck: CoupCard[] = [];
  for (const role of roles) {
    for (let v = 1; v <= 3; v += 1) {
      deck.push(mintCard(state, role, v as CoupArtVariant));
    }
  }
  return shuffle(deck);
}

function playerById(state: CoupState, id: string): CoupPlayerState | undefined {
  return state.players.find((p) => p.id === id);
}

function alivePlayers(state: CoupState): CoupPlayerState[] {
  return state.players.filter((p) => p.alive);
}

function aliveIds(state: CoupState): string[] {
  return alivePlayers(state).map((p) => p.id);
}

function emptyTurn(actorId: string): CoupTurn {
  return {
    step: 'declare',
    actorId,
    actionKind: null,
    claimedRole: null,
    targetId: null,
    paidCoins: 0,
    pendingResponderIds: [],
    passedIds: [],
    endsAtMs: null,
    blockerId: null,
    blockClaimedRole: null,
    challengeKind: null,
    challengerId: null,
    challengedId: null,
    resolveMode: null,
    resolvePlayerId: null,
    loseQueue: [],
    afterChallengeContinue: null,
    exchangePool: null,
    inquisitorDrawn: null,
    examineCard: null,
    examineTargetId: null,
  };
}

function setGameOverIfNeeded(state: CoupState): boolean {
  const alive = alivePlayers(state);
  if (alive.length <= 1) {
    const winner = alive[0];
    state.phase = 'game_over';
    state.turn = null;
    state.result = {
      winners: winner ? [winner.id] : [],
      reason: winner ? `${winner.name} ครองราชสำนัก` : 'ไม่มีผู้ชนะ',
    };
    state.lastEvent = state.result.reason;
    return true;
  }
  return false;
}

function prunePendingResponders(state: CoupState): void {
  const turn = state.turn;
  if (!turn) return;
  const alive = new Set(aliveIds(state));
  turn.pendingResponderIds = turn.pendingResponderIds.filter((id) => alive.has(id));
  turn.passedIds = turn.passedIds.filter((id) => alive.has(id));
}

/** Face-down influence lost → revealed. Coins zeroed on elimination. */
function loseInfluence(state: CoupState, playerId: string, cardId: string): void {
  const p = playerById(state, playerId);
  if (!p || !p.alive) return;
  const idx = p.influence.findIndex((c) => c.id === cardId);
  if (idx < 0) reject('ไม่พบการ์ดที่เลือก');
  const [card] = p.influence.splice(idx, 1);
  if (!card) reject('ไม่พบการ์ดที่เลือก');
  p.revealed.push(card);
  state.lastEvent = `${p.name} เสียอิทธิพล (${COUP_ROLE_LABEL_TH[card.role]})`;
  if (p.influence.length === 0) {
    p.alive = false;
    p.coins = 0;
    state.lastEvent = `${p.name} ตกรอบ`;
    prunePendingResponders(state);
  }
}

function enqueueLose(state: CoupState, playerId: string): void {
  const turn = state.turn;
  if (!turn) return;
  const p = playerById(state, playerId);
  if (!p?.alive || p.influence.length === 0) return;
  if (!turn.loseQueue.includes(playerId)) turn.loseQueue.push(playerId);
}

function beginLoseInfluenceIfNeeded(state: CoupState): boolean {
  const turn = state.turn;
  if (!turn) return false;
  while (turn.loseQueue.length > 0) {
    const id = turn.loseQueue[0]!;
    const p = playerById(state, id);
    if (!p?.alive || p.influence.length === 0) {
      turn.loseQueue.shift();
      continue;
    }
    turn.step = 'resolve';
    turn.resolveMode = 'lose_influence';
    turn.resolvePlayerId = id;
    turn.pendingResponderIds = [];
    turn.passedIds = [];
    turn.endsAtMs = null;
    return true;
  }
  turn.resolveMode = null;
  turn.resolvePlayerId = null;
  return false;
}

/** Shuffle card into court and draw a fresh replacement with a new id (role hidden in events). */
function replaceShownCard(state: CoupState, playerId: string, cardId: string): void {
  const p = playerById(state, playerId);
  if (!p) return;
  const idx = p.influence.findIndex((c) => c.id === cardId);
  if (idx < 0) return;
  const [shown] = p.influence.splice(idx, 1);
  if (!shown) return;
  state.courtDeck.push(shown);
  state.courtDeck = shuffle(state.courtDeck);
  const drawn = state.courtDeck.shift();
  if (drawn) {
    // Mint a new physical id so outsiders cannot correlate the replacement.
    const replacement = mintCard(state, drawn.role, drawn.artVariant);
    p.influence.push(replacement);
  }
  state.lastEvent = `${p.name} โชว์${COUP_ROLE_LABEL_TH[shown.role]} สำเร็จ แล้วจั่วการ์ดใหม่`;
}

function openReactionWindow(state: CoupState, step: CoupTurnStep, responders: string[]): void {
  const turn = state.turn!;
  turn.step = step;
  turn.pendingResponderIds = responders;
  turn.passedIds = [];
  turn.endsAtMs = Date.now() + COUP_REACTION_WINDOW_MS;
  turn.resolveMode = null;
  turn.resolvePlayerId = null;
}

function challengeResponders(state: CoupState, challengedId: string): string[] {
  return aliveIds(state).filter((id) => id !== challengedId);
}

function blockResponders(state: CoupState): string[] {
  const turn = state.turn!;
  const kind = turn.actionKind;
  if (kind === 'foreign_aid') {
    return aliveIds(state).filter((id) => id !== turn.actorId);
  }
  if (kind === 'assassinate' || kind === 'steal') {
    const t = turn.targetId;
    if (!t) return [];
    const tp = playerById(state, t);
    return tp?.alive ? [t] : [];
  }
  return [];
}

function legalBlockRoles(state: CoupState, playerId: string): CoupRole[] {
  const turn = state.turn;
  if (!turn || turn.step !== 'block') return [];
  if (!turn.pendingResponderIds.includes(playerId) || turn.passedIds.includes(playerId)) return [];
  const kind = turn.actionKind;
  if (kind === 'foreign_aid') return ['duke'];
  if (kind === 'assassinate') {
    if (turn.targetId !== playerId) return [];
    return ['contessa'];
  }
  if (kind === 'steal') {
    if (turn.targetId !== playerId) return [];
    return state.options.inquisitor ? ['captain', 'inquisitor'] : ['captain', 'ambassador'];
  }
  return [];
}

function goToBlockOrResolve(state: CoupState): void {
  const turn = state.turn!;
  const responders = blockResponders(state);
  if (
    responders.length > 0 &&
    turn.actionKind &&
    ['foreign_aid', 'assassinate', 'steal'].includes(turn.actionKind)
  ) {
    openReactionWindow(state, 'block', responders);
    state.lastEvent = `รอขวาง${COUP_ACTION_LABEL_TH[turn.actionKind]}`;
    return;
  }
  startResolveAction(state);
}

function startResolveAction(state: CoupState): void {
  const turn = state.turn!;
  turn.step = 'resolve';
  turn.endsAtMs = null;
  turn.pendingResponderIds = [];
  turn.passedIds = [];
  turn.challengeKind = null;
  turn.challengerId = null;
  turn.challengedId = null;

  const kind = turn.actionKind;
  const actor = playerById(state, turn.actorId);
  if (!actor?.alive) {
    // Actor died mid-turn (lost their own challenge) — action fails, next turn.
    finishTurn(state);
    return;
  }

  switch (kind) {
    case 'income':
      actor.coins += 1;
      state.lastEvent = `${actor.name} ได้รายได้ +1`;
      finishTurn(state);
      break;
    case 'foreign_aid':
      actor.coins += 2;
      state.lastEvent = `${actor.name} ได้ความช่วยเหลือต่างประเทศ +2`;
      finishTurn(state);
      break;
    case 'tax':
      actor.coins += 3;
      state.lastEvent = `${actor.name} เก็บภาษี +3`;
      finishTurn(state);
      break;
    case 'coup': {
      const target = turn.targetId ? playerById(state, turn.targetId) : undefined;
      if (!target?.alive) {
        state.lastEvent = 'เป้าหมายไม่อยู่แล้ว';
        finishTurn(state);
        break;
      }
      enqueueLose(state, target.id);
      state.lastEvent = `${actor.name} รัฐประหาร ${target.name}`;
      if (!beginLoseInfluenceIfNeeded(state)) finishTurn(state);
      break;
    }
    case 'assassinate': {
      const target = turn.targetId ? playerById(state, turn.targetId) : undefined;
      if (!target?.alive) {
        state.lastEvent = 'เป้าหมายไม่อยู่แล้ว — การลอบสังหารไม่มีผล';
        finishTurn(state);
        break;
      }
      enqueueLose(state, target.id);
      state.lastEvent = `${actor.name} ลอบสังหาร ${target.name}`;
      if (!beginLoseInfluenceIfNeeded(state)) finishTurn(state);
      break;
    }
    case 'steal': {
      const target = turn.targetId ? playerById(state, turn.targetId) : undefined;
      if (!target?.alive) {
        finishTurn(state);
        break;
      }
      const stolen = Math.min(2, target.coins);
      target.coins -= stolen;
      actor.coins += stolen;
      state.lastEvent = `${actor.name} ขโมย ${stolen} เหรียญจาก ${target.name}`;
      finishTurn(state);
      break;
    }
    case 'exchange':
      if (state.options.inquisitor) {
        const drawn = state.courtDeck.shift() ?? null;
        turn.inquisitorDrawn = drawn;
        turn.resolveMode = 'inquisitor_exchange';
        turn.resolvePlayerId = actor.id;
        state.lastEvent = `${actor.name} กำลังแลกเปลี่ยน (ผู้ไต่สวน)`;
      } else {
        const drawn: CoupCard[] = [];
        for (let i = 0; i < 2; i += 1) {
          const c = state.courtDeck.shift();
          if (c) drawn.push(c);
        }
        turn.exchangePool = [...actor.influence, ...drawn];
        turn.resolveMode = 'exchange';
        turn.resolvePlayerId = actor.id;
        state.lastEvent = `${actor.name} กำลังแลกเปลี่ยน`;
      }
      break;
    case 'examine': {
      // Target was chosen at declare — do not reopen pick (prevents retargeting).
      const target = turn.targetId ? playerById(state, turn.targetId) : undefined;
      if (!target?.alive) {
        state.lastEvent = 'เป้าหมายไม่อยู่แล้ว — การตรวจสอบไม่มีผล';
        finishTurn(state);
        break;
      }
      turn.examineTargetId = target.id;
      turn.resolveMode = 'examine_offer';
      turn.resolvePlayerId = target.id;
      state.lastEvent = `${actor.name} ตรวจสอบ ${target.name}`;
      break;
    }
    default:
      finishTurn(state);
  }
}

function finishTurn(state: CoupState): void {
  if (setGameOverIfNeeded(state)) return;
  const order = state.playerOrder;
  const cur = state.currentPlayerId;
  const start = order.indexOf(cur);
  for (let step = 1; step <= order.length; step += 1) {
    const id = order[(start + step) % order.length];
    if (!id) continue;
    const p = playerById(state, id);
    if (p?.alive) {
      state.currentPlayerId = id;
      state.turn = emptyTurn(id);
      state.lastEvent = `ตาของ ${p.name}`;
      return;
    }
  }
  setGameOverIfNeeded(state);
}

function afterLoseInfluenceResolved(state: CoupState): void {
  if (setGameOverIfNeeded(state)) return;
  const turn = state.turn;
  if (!turn) return;

  // Continue after challenge-related losses.
  if (turn.afterChallengeContinue === 'block_or_resolve') {
    turn.afterChallengeContinue = null;
    if (beginLoseInfluenceIfNeeded(state)) return;
    // Claimer won challenge — action continues.
    if (!playerById(state, turn.actorId)?.alive) {
      finishTurn(state);
      return;
    }
    goToBlockOrResolve(state);
    return;
  }
  if (turn.afterChallengeContinue === 'resolve_action') {
    turn.afterChallengeContinue = null;
    if (beginLoseInfluenceIfNeeded(state)) return;
    // Blocker was bluffing — skip a second block window and resolve the action.
    if (!playerById(state, turn.actorId)?.alive) {
      finishTurn(state);
      return;
    }
    startResolveAction(state);
    return;
  }
  if (turn.afterChallengeContinue === 'resolve_blocked') {
    turn.afterChallengeContinue = null;
    if (beginLoseInfluenceIfNeeded(state)) return;
    state.lastEvent = 'การขวางสำเร็จ — แอ็กชันล้มเหลว';
    finishTurn(state);
    return;
  }
  if (turn.afterChallengeContinue === 'abort_action') {
    turn.afterChallengeContinue = null;
    if (beginLoseInfluenceIfNeeded(state)) return;
    state.lastEvent = 'การท้าทายสำเร็จ — แอ็กชันล้มเหลว';
    finishTurn(state);
    return;
  }

  if (beginLoseInfluenceIfNeeded(state)) return;

  // Normal resolve chain finished (coup / assassinate target lost card).
  if (turn.actionKind && turn.step === 'resolve' && !turn.resolveMode) {
    finishTurn(state);
  }
}

function beginChallenge(state: CoupState, challengerId: string, kind: 'action' | 'block'): void {
  const turn = state.turn!;
  const challengedId = kind === 'action' ? turn.actorId : turn.blockerId;
  if (!challengedId) reject('ไม่มีผู้ถูกท้าทาย');
  turn.challengeKind = kind;
  turn.challengerId = challengerId;
  turn.challengedId = challengedId;
  turn.step = 'resolve';
  turn.resolveMode = 'reveal_for_challenge';
  turn.resolvePlayerId = challengedId;
  turn.pendingResponderIds = [];
  turn.passedIds = [];
  turn.endsAtMs = null;
  const claim = kind === 'action' ? turn.claimedRole : turn.blockClaimedRole;
  state.lastEvent = `${playerById(state, challengerId)?.name ?? '—'} ท้าทาย${claim ? COUP_ROLE_LABEL_TH[claim] : ''}`;
}

function onChallengeResolved(state: CoupState, challengedWon: boolean): void {
  const turn = state.turn!;
  const kind = turn.challengeKind;
  const challengerId = turn.challengerId;
  const challengedId = turn.challengedId;

  turn.challengeKind = null;
  turn.challengerId = null;
  turn.challengedId = null;
  turn.resolveMode = null;
  turn.resolvePlayerId = null;

  if (challengedWon) {
    if (challengerId) enqueueLose(state, challengerId);
    if (kind === 'action') {
      turn.afterChallengeContinue = 'block_or_resolve';
    } else {
      // Block claim proven — action fails after challenger loses influence.
      turn.afterChallengeContinue = 'resolve_blocked';
    }
    if (beginLoseInfluenceIfNeeded(state)) return;
    if (turn.afterChallengeContinue === 'block_or_resolve') {
      turn.afterChallengeContinue = null;
      goToBlockOrResolve(state);
    } else if (turn.afterChallengeContinue === 'resolve_blocked') {
      turn.afterChallengeContinue = null;
      state.lastEvent = 'การขวางสำเร็จ — แอ็กชันล้มเหลว';
      finishTurn(state);
    }
    return;
  }

  // Challenged lost (bluff or concede).
  if (challengedId) enqueueLose(state, challengedId);

  if (kind === 'action') {
    // Action fails — refund Assassinate cost.
    const actor = playerById(state, turn.actorId);
    if (actor && turn.paidCoins > 0 && turn.actionKind === 'assassinate') {
      actor.coins += turn.paidCoins;
      turn.paidCoins = 0;
    }
    // Double danger: if assassinate and target challenged and still alive after their loss from...
    // Actually when ACTION is challenged and actor loses, action fails — no assassinate effect.
    // Double danger case (a): target challenges Assassin, Assassin shows → challenger (target) loses 1, then assassinate proceeds.
    // That's challengedWon path above.
    // Double danger case (b): target bluffs Contessa on block, gets challenged, loses — then assassinate proceeds.
    if (beginLoseInfluenceIfNeeded(state)) {
      turn.afterChallengeContinue = 'abort_action';
      return;
    }
    state.lastEvent = 'การท้าทายสำเร็จ — แอ็กชันล้มเหลว';
    finishTurn(state);
    return;
  }

  // Block challenge: blocker was bluffing — block fails, action proceeds (no refund of assassin cost).
  turn.blockerId = null;
  turn.blockClaimedRole = null;
  if (beginLoseInfluenceIfNeeded(state)) {
    turn.afterChallengeContinue = 'resolve_action';
    return;
  }
  startResolveAction(state);
}

function passAllRemaining(state: CoupState): void {
  const turn = state.turn;
  if (!turn) return;
  if (turn.step !== 'challenge' && turn.step !== 'block' && turn.step !== 'challenge_block') return;
  for (const id of turn.pendingResponderIds) {
    if (!turn.passedIds.includes(id)) turn.passedIds.push(id);
  }
  advanceReactionWindow(state);
}

function advanceReactionWindow(state: CoupState): void {
  const turn = state.turn!;
  prunePendingResponders(state);
  const remaining = turn.pendingResponderIds.filter((id) => !turn.passedIds.includes(id));
  if (remaining.length > 0) return;

  turn.endsAtMs = null;
  if (turn.step === 'challenge') {
    goToBlockOrResolve(state);
  } else if (turn.step === 'block') {
    // Nobody blocked — resolve action.
    startResolveAction(state);
  } else if (turn.step === 'challenge_block') {
    // Nobody challenged the block — block stands, action fails (no refund).
    state.lastEvent = 'การขวางสำเร็จ — แอ็กชันล้มเหลว';
    finishTurn(state);
  }
}

function legalDeclareActions(state: CoupState, playerId: string): CoupActionKind[] {
  if (state.phase !== 'playing') return [];
  const turn = state.turn;
  if (!turn || turn.step !== 'declare' || turn.actorId !== playerId) return [];
  const p = playerById(state, playerId);
  if (!p?.alive) return [];
  if (p.coins >= 10) return ['coup'];
  const actions: CoupActionKind[] = ['income', 'foreign_aid'];
  if (p.coins >= 7) actions.push('coup');
  actions.push('tax');
  if (p.coins >= 3) actions.push('assassinate');
  actions.push('steal');
  actions.push('exchange');
  if (state.options.inquisitor) actions.push('examine');
  return actions;
}

function legalTargets(state: CoupState, kind: CoupActionKind, actorId: string): string[] {
  const others = alivePlayers(state).filter((p) => p.id !== actorId);
  if (kind === 'coup' || kind === 'assassinate' || kind === 'examine') {
    return others.map((p) => p.id);
  }
  if (kind === 'steal') {
    return others.filter((p) => p.coins > 0).map((p) => p.id);
  }
  return [];
}

/** Begin interactive 2p setup — private 5-card sets; deal only after both confirm. */
function beginTwoPlayerSetup(state: CoupState, inquisitor: boolean): void {
  const roles = inquisitor ? INQ_ROLES : BASE_ROLES;
  const sets: CoupCard[][] = [[], [], []];
  for (let s = 0; s < 3; s += 1) {
    for (const role of roles) {
      sets[s]!.push(mintCard(state, role, ((s % 3) + 1) as CoupArtVariant));
    }
    sets[s] = shuffle(sets[s]!);
  }
  const [a, b] = state.players;
  if (!a || !b) reject('ตัวแปร 2 ผู้เล่นต้องมีผู้เล่น 2 คน');
  state.phase = 'setup';
  state.turn = null;
  state.setup = {
    optionsByPlayerId: {
      [a.id]: sets[0]!,
      [b.id]: sets[1]!,
    },
    selectedCardIdByPlayerId: { [a.id]: null, [b.id]: null },
    confirmedByPlayerId: { [a.id]: false, [b.id]: false },
    remainingSet: sets[2]!,
  };
  state.courtDeck = [];
  state.lastEvent = 'เลือกลักษณะ 1 จาก 5 (ลับ) — พร้อมกัน';
}

/** Apply locked keeps, remove the other 8, deal 1 each from the third set, start play. */
function finishTwoPlayerSetup(state: CoupState): void {
  const setup = state.setup;
  if (!setup) reject('ไม่ได้อยู่ในขั้นตั้งค่า');
  const [a, b] = state.players;
  if (!a || !b) reject('ตัวแปร 2 ผู้เล่นต้องมีผู้เล่น 2 คน');

  for (const p of [a, b]) {
    const options = setup.optionsByPlayerId[p.id] ?? [];
    const keepId = setup.selectedCardIdByPlayerId[p.id];
    if (!keepId || !setup.confirmedByPlayerId[p.id]) reject('ยังเลือกไม่ครบ');
    const keep = options.find((c) => c.id === keepId);
    if (!keep) reject('การ์ดที่เลือกไม่ถูกต้อง');
    const discarded = options.filter((c) => c.id !== keepId);
    state.removedFromGame.push(...discarded);
    p.influence = [keep];
  }

  const third = shuffle(setup.remainingSet);
  a.influence.push(third.shift()!);
  b.influence.push(third.shift()!);
  state.courtDeck = third;
  state.setup = null;
  state.phase = 'playing';
  state.turn = emptyTurn(state.currentPlayerId);
  const starter = playerById(state, state.currentPlayerId);
  state.lastEvent = `เริ่มเกม — ตาของ ${starter?.name ?? '—'}`;
}

function setupNormal(state: CoupState, inquisitor: boolean): void {
  const deck = buildDeck(state, inquisitor);
  for (const p of state.players) {
    p.influence.push(deck.shift()!, deck.shift()!);
  }
  state.courtDeck = deck;
}

export function applyCoupTimerExpiry(state: CoupState): CoupState {
  if (state.phase !== 'playing' || !state.turn) return state;
  const turn = state.turn;
  if (turn.endsAtMs == null) return state;
  if (Date.now() < turn.endsAtMs) return state;
  if (turn.step !== 'challenge' && turn.step !== 'block' && turn.step !== 'challenge_block') {
    return state;
  }
  const s = cloneState(state);
  s.lastEvent = 'หมดเวลา — ถือว่าผ่าน';
  passAllRemaining(s);
  return s;
}

function getPlayerView(state: CoupState, playerId: string): CoupPlayerView {
  const me = playerById(state, playerId);
  const turn = state.turn;
  const step =
    turn?.step ??
    (state.phase === 'game_over' ? 'game_over' : state.phase === 'setup' ? null : null);

  const mapInfluence = (p: CoupPlayerState): CoupViewCard[] => {
    if (p.id === playerId) return p.influence.map((c) => ({ ...c }));
    return p.influence.map(
      (_, slot): CoupHiddenCard => ({
        id: coupHiddenCardId(p.id, slot),
        faceDown: true,
      }),
    );
  };

  const claimedForChallenge =
    turn?.challengeKind === 'block' ? turn.blockClaimedRole : (turn?.claimedRole ?? null);

  let canRevealClaimedRole = false;
  if (
    me &&
    turn?.resolveMode === 'reveal_for_challenge' &&
    turn.resolvePlayerId === playerId &&
    claimedForChallenge
  ) {
    canRevealClaimedRole = me.influence.some((c) => c.role === claimedForChallenge);
  }

  const selectableCardIds: string[] = [];
  if (me && turn?.resolvePlayerId === playerId) {
    if (turn.resolveMode === 'lose_influence' || turn.resolveMode === 'examine_offer') {
      selectableCardIds.push(...me.influence.map((c) => c.id));
    } else if (turn.resolveMode === 'reveal_for_challenge' && claimedForChallenge) {
      selectableCardIds.push(
        ...me.influence.filter((c) => c.role === claimedForChallenge).map((c) => c.id),
      );
    } else if (turn.resolveMode === 'inquisitor_exchange') {
      selectableCardIds.push(...me.influence.map((c) => c.id));
    }
  }

  const isPending =
    !!turn && turn.pendingResponderIds.includes(playerId) && !turn.passedIds.includes(playerId);

  const canChallenge =
    isPending && (turn!.step === 'challenge' || turn!.step === 'challenge_block');
  const blockRoles = turn ? legalBlockRoles(state, playerId) : [];
  const canPass = isPending;
  const isResolveActor = !!turn && turn.resolvePlayerId === playerId && !!turn.resolveMode;
  const isDeclare = !!turn && turn.step === 'declare' && turn.actorId === playerId;

  const setup = state.setup;
  const inSetup = state.phase === 'setup' && !!setup;
  const setupConfirmed = inSetup ? !!setup!.confirmedByPlayerId[playerId] : false;
  // Own options only — never attach another seat's set to this view.
  const setupOptions =
    inSetup && me ? (setup!.optionsByPlayerId[playerId] ?? []).map((c) => ({ ...c })) : null;
  const setupSelectedCardId =
    inSetup && me ? (setup!.selectedCardIdByPlayerId[playerId] ?? null) : null;
  const canSetupAct = inSetup && !!me && !setupConfirmed;

  const canAct =
    canSetupAct ||
    (state.phase === 'playing' &&
      !!me?.alive &&
      (isDeclare || canChallenge || blockRoles.length > 0 || canPass || isResolveActor));

  if (canSetupAct && setupOptions) {
    selectableCardIds.push(...setupOptions.map((c) => c.id));
  }

  const legalActions = isDeclare ? legalDeclareActions(state, playerId) : [];
  let legalTargetIds: string[] = [];
  if (isDeclare) {
    // Union of targets for actions that need them — client filters per action.
    const kinds = legalActions.filter((k) =>
      ['coup', 'assassinate', 'steal', 'examine'].includes(k),
    );
    const set = new Set<string>();
    for (const k of kinds) {
      for (const id of legalTargets(state, k, playerId)) set.add(id);
    }
    legalTargetIds = [...set];
  } else if (turn?.resolveMode === 'examine_pick_target' && turn.resolvePlayerId === playerId) {
    legalTargetIds = legalTargets(state, 'examine', playerId);
  }

  const showExchange = turn?.resolveMode === 'exchange' && turn.resolvePlayerId === playerId;
  const showInqDrawn =
    turn?.resolveMode === 'inquisitor_exchange' && turn.resolvePlayerId === playerId;
  const showExamine =
    !!turn?.examineCard &&
    (playerId === turn.resolvePlayerId ||
      playerId === turn.examineTargetId ||
      (turn.resolveMode === 'examine_decision' && playerId === turn.actorId));

  return {
    phase: state.phase,
    turnStep: step === 'game_over' ? null : (step as CoupTurnStep | null),
    options: { ...state.options },
    courtCount: state.courtDeck.length,
    currentPlayerId: state.currentPlayerId,
    myId: playerId,
    setupOptions,
    setupSelectedCardId,
    setupConfirmed,
    canAct,
    legalActions,
    legalTargetIds,
    legalBlockRoles: blockRoles,
    canChallenge,
    canPass,
    canRevealClaimedRole,
    claimedRole: claimedForChallenge,
    blockClaimedRole: turn?.blockClaimedRole ?? null,
    actorId: turn?.actorId ?? null,
    targetId: turn?.targetId ?? null,
    actionKind: turn?.actionKind ?? null,
    blockerId: turn?.blockerId ?? null,
    challengerId: turn?.challengerId ?? null,
    challengedId: turn?.challengedId ?? null,
    resolveMode: turn?.resolveMode ?? null,
    resolvePlayerId: turn?.resolvePlayerId ?? null,
    pendingResponderIds: turn?.pendingResponderIds ?? [],
    passedIds: turn?.passedIds ?? [],
    endsAtMs: turn?.endsAtMs ?? null,
    myHand: me?.alive ? me.influence.map((c) => ({ ...c })) : [],
    selectableCardIds,
    exchangePool:
      showExchange && turn?.exchangePool ? turn.exchangePool.map((c) => ({ ...c })) : null,
    inquisitorDrawn: showInqDrawn && turn?.inquisitorDrawn ? { ...turn.inquisitorDrawn } : null,
    examineCard: showExamine && turn?.examineCard ? { ...turn.examineCard } : null,
    examineTargetId: turn?.examineTargetId ?? null,
    players: state.players.map((p) => ({
      id: p.id,
      name: p.name,
      coins: p.coins,
      alive: p.alive,
      influence: mapInfluence(p),
      revealed: p.revealed.map((c) => ({ ...c })),
      isCurrent: state.phase === 'playing' && p.id === state.currentPlayerId,
      ...(inSetup ? { setupConfirmed: !!setup!.confirmedByPlayerId[p.id] } : {}),
    })),
    // Never echo role names / card ids from setup into the public log stream.
    lastEvent: state.lastEvent,
    result: state.result,
  };
}

function getAwaitingPlayerIds(state: CoupState): string[] {
  if (state.phase === 'setup' && state.setup) {
    return state.playerOrder.filter((id) => !state.setup!.confirmedByPlayerId[id]);
  }
  if (state.phase !== 'playing' || !state.turn) return [];
  const turn = state.turn;
  if (turn.resolvePlayerId) return [turn.resolvePlayerId];
  if (turn.step === 'challenge' || turn.step === 'block' || turn.step === 'challenge_block') {
    return turn.pendingResponderIds.filter((id) => !turn.passedIds.includes(id));
  }
  if (turn.step === 'declare') return [turn.actorId];
  return [];
}

export const coupGame: GameDefinition<CoupState, CoupAction> = {
  id: 'coup',
  name: 'Coup',
  description: 'บลัฟฟ์ในราชสำนัก — อ้างอิทธิพล ท้าทาย ขวาง เหลือผู้เล่นคนสุดท้ายคือผู้ชนะ (2–6 คน)',
  minPlayers: 2,
  maxPlayers: 6,
  thumbnail: COVER,

  setup(players: Player[], options?: unknown): CoupState {
    const opts = parseCoupLobbyOptions(options);
    const order = shuffle(players.map((p) => p.id));
    const starterId = order[0]!;
    const twoPlayer = players.length === 2;

    const state: CoupState = {
      phase: 'playing',
      options: opts,
      playerOrder: order,
      players: order.map((id) => {
        const raw = players.find((p) => p.id === id)!;
        const isStarter = id === starterId;
        return {
          id,
          name: raw.name,
          coins: twoPlayer ? (isStarter ? 1 : 2) : 2,
          influence: [],
          revealed: [],
          alive: true,
        };
      }),
      courtDeck: [],
      removedFromGame: [],
      setup: null,
      currentPlayerId: starterId,
      turn: emptyTurn(starterId),
      lastEvent: 'เริ่มเกม',
      result: null,
      nextCardSeq: 1,
    };

    if (twoPlayer && opts.twoPlayerVariant) {
      beginTwoPlayerSetup(state, opts.inquisitor);
      return state;
    }

    setupNormal(state, opts.inquisitor);
    const starter = playerById(state, starterId);
    state.lastEvent = `เริ่มเกม — ตาของ ${starter?.name ?? '—'}`;
    return state;
  },

  onAction(state: CoupState, playerId: string, action: CoupAction): CoupState {
    if (action.type === 'timer_expire') reject('ไม่สามารถส่งแอ็กชันนี้ได้');
    if (state.phase === 'game_over') reject('เกมจบแล้ว');

    const s = cloneState(state);
    const actor = playerById(s, playerId);
    if (!actor) reject('ไม่พบผู้เล่น');

    if (s.phase === 'setup') {
      const setup = s.setup;
      if (!setup) reject('ไม่ได้อยู่ในขั้นตั้งค่า');
      if (!setup.optionsByPlayerId[playerId]) reject('คุณไม่ได้อยู่ในขั้นตั้งค่านี้');

      switch (action.type) {
        case 'setup_select': {
          if (setup.confirmedByPlayerId[playerId]) reject('ยืนยันการเลือกแล้ว');
          const options = setup.optionsByPlayerId[playerId] ?? [];
          if (!options.some((c) => c.id === action.cardId)) reject('การ์ดนี้ไม่อยู่ในชุดของคุณ');
          setup.selectedCardIdByPlayerId[playerId] = action.cardId;
          // No lastEvent — selecting must stay fully private (even "X เลือกแล้ว" waits for confirm).
          return s;
        }
        case 'setup_confirm': {
          if (setup.confirmedByPlayerId[playerId]) reject('ยืนยันการเลือกแล้ว');
          const keepId = setup.selectedCardIdByPlayerId[playerId];
          if (!keepId) reject('ต้องเลือกการ์ดก่อนยืนยัน');
          const options = setup.optionsByPlayerId[playerId] ?? [];
          if (!options.some((c) => c.id === keepId)) reject('การ์ดที่เลือกไม่ถูกต้อง');
          setup.confirmedByPlayerId[playerId] = true;
          // Public progress only — never name the kept role or option set.
          s.lastEvent = `${actor.name} เลือกแล้ว`;
          const allDone = s.playerOrder.every((id) => setup.confirmedByPlayerId[id]);
          if (allDone) finishTwoPlayerSetup(s);
          return s;
        }
        default:
          reject('ยังไม่เริ่มเกม — เลือกลักษณะก่อน');
      }
    }

    if (s.phase !== 'playing') reject('เกมจบแล้ว');
    const turn = s.turn;
    if (!turn) reject('ไม่ได้อยู่ในเทิร์น');
    if (!actor.alive && action.type !== 'pass') reject('คุณตกรอบแล้ว');

    switch (action.type) {
      case 'setup_select':
      case 'setup_confirm':
        reject('ไม่ได้อยู่ในขั้นตั้งค่า');
        break;
      case 'declare': {
        if (turn.step !== 'declare' || turn.actorId !== playerId) reject('ยังไม่ถึงตาประกาศของคุณ');
        const legal = legalDeclareActions(s, playerId);
        if (!legal.includes(action.action)) reject('แอ็กชันนี้ใช้ไม่ได้ตอนนี้');
        const needTarget = ['coup', 'assassinate', 'steal', 'examine'].includes(action.action);
        if (needTarget) {
          const tid = action.targetId;
          if (!tid || !legalTargets(s, action.action, playerId).includes(tid)) {
            reject('ต้องเลือกเป้าหมายที่ถูกต้อง');
          }
          turn.targetId = tid!;
        } else {
          turn.targetId = null;
        }

        turn.actionKind = action.action;
        turn.claimedRole = coupClaimRoleForAction(action.action, s.options.inquisitor);
        turn.paidCoins = 0;

        // Pay costs immediately.
        if (action.action === 'coup') {
          if (actor.coins < 7) reject('เหรียญไม่พอ');
          actor.coins -= 7;
          turn.paidCoins = 7;
        } else if (action.action === 'assassinate') {
          if (actor.coins < 3) reject('เหรียญไม่พอ');
          actor.coins -= 3;
          turn.paidCoins = 3;
        }

        const label = COUP_ACTION_LABEL_TH[action.action];
        const targetName = turn.targetId ? playerById(s, turn.targetId)?.name : null;
        s.lastEvent = targetName
          ? `${actor.name} ประกาศ${label} → ${targetName}`
          : `${actor.name} ประกาศ${label}`;

        // Character actions → challenge window; else block or resolve.
        if (turn.claimedRole) {
          openReactionWindow(s, 'challenge', challengeResponders(s, turn.actorId));
        } else if (action.action === 'foreign_aid') {
          goToBlockOrResolve(s);
        } else {
          // income / coup — no challenge, no block
          startResolveAction(s);
        }
        return s;
      }

      case 'challenge': {
        if (turn.step !== 'challenge' && turn.step !== 'challenge_block') {
          reject('ตอนนี้ท้าทายไม่ได้');
        }
        if (!turn.pendingResponderIds.includes(playerId) || turn.passedIds.includes(playerId)) {
          reject('คุณท้าทายไม่ได้');
        }
        // First received wins — clear window immediately.
        beginChallenge(s, playerId, turn.step === 'challenge' ? 'action' : 'block');
        return s;
      }

      case 'block': {
        if (turn.step !== 'block') reject('ตอนนี้ขวางไม่ได้');
        if (!turn.pendingResponderIds.includes(playerId) || turn.passedIds.includes(playerId)) {
          reject('คุณขวางไม่ได้');
        }
        const roles = legalBlockRoles(s, playerId);
        if (!roles.includes(action.withRole)) reject('ขวางด้วยตัวละครนี้ไม่ได้');
        // First received wins.
        turn.blockerId = playerId;
        turn.blockClaimedRole = action.withRole;
        s.lastEvent = `${actor.name} ขวางด้วย${COUP_ROLE_LABEL_TH[action.withRole]}`;
        openReactionWindow(s, 'challenge_block', challengeResponders(s, playerId));
        return s;
      }

      case 'pass': {
        if (turn.step !== 'challenge' && turn.step !== 'block' && turn.step !== 'challenge_block') {
          reject('ตอนนี้ผ่านไม่ได้');
        }
        if (!turn.pendingResponderIds.includes(playerId)) reject('คุณผ่านไม่ได้');
        if (!turn.passedIds.includes(playerId)) turn.passedIds.push(playerId);
        advanceReactionWindow(s);
        return s;
      }

      case 'reveal_for_challenge': {
        if (turn.resolveMode !== 'reveal_for_challenge' || turn.resolvePlayerId !== playerId) {
          reject('ยังไม่ถึงเวลาโชว์การ์ด');
        }
        const claim = turn.challengeKind === 'block' ? turn.blockClaimedRole : turn.claimedRole;
        if (!claim) reject('ไม่มีตัวละครที่อ้าง');
        const card = actor.influence.find((c) => c.id === action.cardId);
        if (!card || card.role !== claim) reject('การ์ดนี้ไม่ตรงกับที่อ้าง');
        // Show succeeds — shuffle back + redraw (hidden), challenger loses influence.
        replaceShownCard(s, playerId, card.id);
        onChallengeResolved(s, true);
        return s;
      }

      case 'concede_challenge': {
        if (turn.resolveMode !== 'reveal_for_challenge' || turn.resolvePlayerId !== playerId) {
          reject('ยังไม่ถึงเวลาตอบท้าทาย');
        }
        s.lastEvent = `${actor.name} ยอมเสียอิทธิพล`;
        onChallengeResolved(s, false);
        return s;
      }

      case 'choose_lose_influence': {
        if (turn.resolveMode !== 'lose_influence' || turn.resolvePlayerId !== playerId) {
          reject('ยังไม่ถึงเวลาเลือกเสียอิทธิพล');
        }
        if (!actor.influence.some((c) => c.id === action.cardId)) reject('ไม่พบการ์ด');
        loseInfluence(s, playerId, action.cardId);
        // Pop from queue
        if (turn.loseQueue[0] === playerId) turn.loseQueue.shift();
        turn.resolveMode = null;
        turn.resolvePlayerId = null;
        afterLoseInfluenceResolved(s);
        return s;
      }

      case 'exchange_keep': {
        if (turn.resolveMode !== 'exchange' || turn.resolvePlayerId !== playerId) {
          reject('ยังไม่ถึงเวลาแลกเปลี่ยน');
        }
        const pool = turn.exchangePool;
        if (!pool) reject('ไม่มีกองแลกเปลี่ยน');
        const keepN = actor.influence.length;
        if (action.keepCardIds.length !== keepN) reject(`ต้องเลือกเก็บ ${keepN} ใบ`);
        const poolIds = new Set(pool!.map((c) => c.id));
        const keep: CoupCard[] = [];
        for (const id of action.keepCardIds) {
          if (!poolIds.has(id)) reject('การ์ดไม่อยู่ในกองแลกเปลี่ยน');
          if (keep.some((c) => c.id === id)) reject('เลือกการ์ดซ้ำ');
          const card = pool!.find((c) => c.id === id)!;
          keep.push(card);
        }
        const returned = pool!.filter((c) => !action.keepCardIds.includes(c.id));
        actor.influence = keep;
        s.courtDeck.push(...returned);
        s.courtDeck = shuffle(s.courtDeck);
        turn.exchangePool = null;
        turn.resolveMode = null;
        turn.resolvePlayerId = null;
        s.lastEvent = `${actor.name} แลกเปลี่ยนการ์ดแล้ว`;
        finishTurn(s);
        return s;
      }

      case 'inquisitor_exchange': {
        if (turn.resolveMode !== 'inquisitor_exchange' || turn.resolvePlayerId !== playerId) {
          reject('ยังไม่ถึงเวลาแลกเปลี่ยน');
        }
        const drawn = turn.inquisitorDrawn;
        if (!drawn) reject('ไม่มีการ์ดที่จั่ว');
        if (action.swapCardId == null) {
          // Return drawn to court.
          s.courtDeck.push(drawn!);
          s.courtDeck = shuffle(s.courtDeck);
        } else {
          const idx = actor.influence.findIndex((c) => c.id === action.swapCardId);
          if (idx < 0) reject('ไม่พบการ์ดที่จะสลับ');
          const [old] = actor.influence.splice(idx, 1);
          actor.influence.push(drawn!);
          if (old) s.courtDeck.push(old);
          s.courtDeck = shuffle(s.courtDeck);
        }
        turn.inquisitorDrawn = null;
        turn.resolveMode = null;
        turn.resolvePlayerId = null;
        s.lastEvent = `${actor.name} แลกเปลี่ยนการ์ดแล้ว`;
        finishTurn(s);
        return s;
      }

      case 'examine_pick_target': {
        if (turn.resolveMode !== 'examine_pick_target' || turn.resolvePlayerId !== playerId) {
          reject('ยังไม่ถึงเวลาเลือกเป้าหมาย');
        }
        if (!legalTargets(s, 'examine', playerId).includes(action.targetId)) {
          reject('เป้าหมายไม่ถูกต้อง');
        }
        turn.examineTargetId = action.targetId;
        turn.targetId = action.targetId;
        turn.resolveMode = 'examine_offer';
        turn.resolvePlayerId = action.targetId;
        s.lastEvent = `${actor.name} ตรวจสอบ ${playerById(s, action.targetId)?.name ?? '—'}`;
        return s;
      }

      case 'examine_offer_card': {
        if (turn.resolveMode !== 'examine_offer' || turn.resolvePlayerId !== playerId) {
          reject('ยังไม่ถึงเวลาเลือกการ์ดให้ดู');
        }
        const card = actor.influence.find((c) => c.id === action.cardId);
        if (!card) reject('ไม่พบการ์ด');
        turn.examineCard = { ...card };
        turn.resolveMode = 'examine_decision';
        turn.resolvePlayerId = turn.actorId;
        s.lastEvent = `${actor.name} ให้ดูการ์ดแล้ว`;
        return s;
      }

      case 'examine_decision': {
        if (turn.resolveMode !== 'examine_decision' || turn.resolvePlayerId !== playerId) {
          reject('ยังไม่ถึงเวลาตัดสินใจ');
        }
        const targetId = turn.examineTargetId;
        const shown = turn.examineCard;
        if (!targetId || !shown) reject('ไม่มีการ์ดที่ตรวจสอบ');
        const target = playerById(s, targetId);
        if (!target?.alive) {
          turn.examineCard = null;
          turn.examineTargetId = null;
          turn.resolveMode = null;
          turn.resolvePlayerId = null;
          finishTurn(s);
          return s;
        }
        if (action.forceSwap) {
          // Target draws NEW from court first, then old card shuffled into court.
          const idx = target.influence.findIndex((c) => c.id === shown!.id);
          if (idx >= 0) {
            const drawn = s.courtDeck.shift();
            if (drawn) {
              const replacement = mintCard(s, drawn.role, drawn.artVariant);
              target.influence[idx] = replacement;
            } else {
              target.influence.splice(idx, 1);
            }
            s.courtDeck.push(shown!);
            s.courtDeck = shuffle(s.courtDeck);
          }
          s.lastEvent = `${actor.name} บังคับให้ ${target.name} เปลี่ยนการ์ด`;
        } else {
          s.lastEvent = `${actor.name} คืนการ์ดให้ ${target.name}`;
        }
        turn.examineCard = null;
        turn.examineTargetId = null;
        turn.resolveMode = null;
        turn.resolvePlayerId = null;
        finishTurn(s);
        return s;
      }

      default:
        reject('แอ็กชันไม่รู้จัก');
    }
  },

  getPlayerView,

  getAwaitingPlayerIds,

  isGameOver(state: CoupState): GameResult | null {
    return state.result;
  },
};
