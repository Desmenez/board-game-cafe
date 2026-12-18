import { countVisibleCrystals, canBlueReachGold, canGreenReachGold } from './path.js';
import {
  emptyStatus,
  s2BasePayout,
  saboteurPayout,
  type SaboteurEdition,
  type SaboteurPlayerSeat,
  type SaboteurRole,
  type SaboteurRoundSummary,
  type SaboteurState,
} from './types.js';

function notTrapped(seat: SaboteurPlayerSeat): boolean {
  return !seat.status.trapped;
}

export function revealAllRoles(state: SaboteurState): Record<string, SaboteurRole> {
  const roles: Record<string, SaboteurRole> = {};
  for (const id of state.playerOrder) {
    const role = state.players[id]?.role;
    if (role) roles[id] = role;
  }
  return roles;
}

export function applyBaseRoundScoring(
  state: SaboteurState,
  goldReached: boolean,
  connectorId: string | null,
): SaboteurRoundSummary {
  const roles = revealAllRoles(state);
  const goldGained: Record<string, number> = {};
  for (const id of state.playerOrder) goldGained[id] = 0;

  const miners = state.playerOrder.filter((id) => state.players[id]?.role === 'miner');
  const saboteurs = state.playerOrder.filter((id) => state.players[id]?.role === 'saboteur');

  let winnersLabel = '';

  if (goldReached) {
    winnersLabel = 'คนขุดทองชนะ';
    const n = miners.length;
    const draft: typeof state.goldDeck = [];
    for (let i = 0; i < n && state.goldDeck.length > 0; i += 1) {
      draft.push(state.goldDeck.pop()!);
    }
    // Counter-clockwise from connector (or next miner CCW from saboteur connector)
    const order = state.playerOrder;
    let startIdx = connectorId ? order.indexOf(connectorId) : 0;
    if (connectorId && state.players[connectorId]?.role === 'saboteur') {
      // next miner counter-clockwise = previous index in clockwise order
      for (let step = 1; step <= order.length; step += 1) {
        const id = order[(startIdx - step + order.length) % order.length]!;
        if (state.players[id]?.role === 'miner') {
          startIdx = order.indexOf(id);
          break;
        }
      }
    } else if (connectorId && state.players[connectorId]?.role === 'miner') {
      startIdx = order.indexOf(connectorId);
    } else {
      startIdx = order.findIndex((id) => state.players[id]?.role === 'miner');
    }

    const minerOrder: string[] = [];
    for (let step = 0; step < order.length; step += 1) {
      const id = order[(startIdx - step + order.length) % order.length]!;
      if (state.players[id]?.role === 'miner') minerOrder.push(id);
    }

    state.phase = 'gold_draft';
    state.goldDraftPile = draft;
    state.goldDraftMinerOrder = minerOrder;
    state.goldDraftCurrentId = minerOrder[0] ?? null;

    return {
      roundNumber: state.roundNumber,
      goldReached: true,
      connectorId,
      roles,
      goldGained,
      winnersLabel,
    };
  }

  // Saboteurs win
  const payout = saboteurPayout(saboteurs.length);
  for (const id of saboteurs) {
    goldGained[id] = payout;
    state.players[id]!.goldNuggets += payout;
  }
  winnersLabel =
    saboteurs.length === 0 ? 'ไม่มีใครได้ทอง (ไม่มีซาโบเตอร์)' : `ซาโบเตอร์ชนะ (+${payout} ต่อคน)`;

  return {
    roundNumber: state.roundNumber,
    goldReached: false,
    connectorId,
    roles,
    goldGained,
    winnersLabel,
  };
}

export function finishBaseGoldPick(state: SaboteurState, playerId: string, cardId: string): void {
  const seat = state.players[playerId];
  if (!seat || state.goldDraftCurrentId !== playerId) return;
  const idx = state.goldDraftPile.findIndex((c) => c.id === cardId);
  if (idx < 0) return;
  const [card] = state.goldDraftPile.splice(idx, 1);
  if (!card) return;
  seat.goldCards.push(card);
  seat.goldNuggets += card.goldValue ?? 0;

  const order = state.goldDraftMinerOrder;
  const pos = order.indexOf(playerId);
  if (state.goldDraftPile.length === 0 || pos < 0) {
    state.goldDraftCurrentId = null;
    state.goldDraftMinerOrder = [];
    return;
  }
  const next = order[(pos + 1) % order.length]!;
  state.goldDraftCurrentId = state.goldDraftPile.length > 0 ? next : null;
}

export function applyS2RoundScoring(
  state: SaboteurState,
  goldReached: boolean,
  connectorId: string | null,
): SaboteurRoundSummary {
  const roles = revealAllRoles(state);
  const goldGained: Record<string, number> = {};
  for (const id of state.playerOrder) goldGained[id] = 0;

  const board = state.board;
  const canBlue = canBlueReachGold(board);
  const canGreen = canGreenReachGold(board);
  const connectorRole = connectorId ? state.players[connectorId]?.role : null;

  const winning = new Set<string>();

  const addRole = (role: SaboteurRole) => {
    for (const id of state.playerOrder) {
      const seat = state.players[id]!;
      if (seat.role === role && notTrapped(seat)) winning.add(id);
    }
  };

  if (goldReached) {
    let blueWins = false;
    let greenWins = false;
    if (connectorRole === 'blue_miner') {
      if (canBlue) blueWins = true;
      else if (canGreen) greenWins = true;
    } else if (connectorRole === 'green_miner') {
      if (canGreen) greenWins = true;
      else if (canBlue) blueWins = true;
    } else {
      // Boss / profiteer / geologist / saboteur connected
      if (canBlue) blueWins = true;
      if (canGreen) greenWins = true;
    }
    if (blueWins) addRole('blue_miner');
    if (greenWins) addRole('green_miner');
    // Boss always wins when gold reached
    addRole('boss');
    // Profiteer always wins
    addRole('profiteer');
  } else {
    addRole('saboteur');
    addRole('profiteer');
  }

  // W excludes geologists
  const wMembers = [...winning].filter((id) => state.players[id]?.role !== 'geologist');
  const W = wMembers.length;
  const base = s2BasePayout(W);

  for (const id of winning) {
    const role = state.players[id]!.role;
    if (role === 'geologist') continue;
    let pay = base;
    if (role === 'boss') pay = Math.max(0, base - 1);
    if (role === 'profiteer') pay = Math.max(0, base - 2);
    goldGained[id] = (goldGained[id] ?? 0) + pay;
    state.players[id]!.goldNuggets += pay;
  }

  // Geologists
  const crystals = countVisibleCrystals(board);
  const geos = state.playerOrder.filter(
    (id) => state.players[id]?.role === 'geologist' && notTrapped(state.players[id]!),
  );
  if (geos.length === 1) {
    goldGained[geos[0]!] = (goldGained[geos[0]!] ?? 0) + crystals;
    state.players[geos[0]!]!.goldNuggets += crystals;
  } else if (geos.length >= 2) {
    const each = Math.floor(crystals / 2);
    for (const id of geos) {
      goldGained[id] = (goldGained[id] ?? 0) + each;
      state.players[id]!.goldNuggets += each;
    }
  }

  // Setup theft resolution
  const thieves = state.playerOrder
    .filter((id) => {
      const s = state.players[id]!;
      return s.status.hasTheft && notTrapped(s);
    })
    .sort(
      (a, b) =>
        (state.players[b]!.status.theftOrder ?? 0) - (state.players[a]!.status.theftOrder ?? 0),
    );

  // Resolve order: most recent first, then clockwise among remaining
  const theftQueue: string[] = [];
  if (thieves.length > 0) {
    const start = thieves[0]!;
    theftQueue.push(start);
    const startIdx = state.playerOrder.indexOf(start);
    for (let step = 1; step < state.playerOrder.length; step += 1) {
      const id = state.playerOrder[(startIdx + step) % state.playerOrder.length]!;
      if (thieves.includes(id) && id !== start) theftQueue.push(id);
    }
  }

  const winnersLabel = goldReached
    ? `ถึงทองแล้ว · W=${W} · ผลึก ${crystals}`
    : `ซาโบเตอร์ฝั่ง · W=${W} · ผลึก ${crystals}`;

  if (theftQueue.length > 0) {
    state.phase = 'theft_resolve';
    state.theftQueue = theftQueue;
    state.theftCurrentId = theftQueue[0] ?? null;
  }

  return {
    roundNumber: state.roundNumber,
    goldReached,
    connectorId,
    roles,
    goldGained,
    crystalCount: crystals,
    winnersLabel,
  };
}

export function clearRoundStatuses(state: SaboteurState): void {
  for (const id of state.playerOrder) {
    state.players[id]!.status = emptyStatus();
  }
}

export function totalGold(seat: SaboteurPlayerSeat, edition?: SaboteurEdition): number {
  // Both editions track running totals on goldNuggets (Base miner picks also push
  // goldCards and add their value here once — never double-count from goldCards).
  void edition;
  return seat.goldNuggets;
}
