import {
  lootValueTotal,
  type GoodCrittersLootCard,
  type GoodCrittersPayoffCard,
  type GoodCrittersPayoffOffer,
  type GoodCrittersPayoffOfferDetail,
  type GoodCrittersPlayerView,
  type GoodCrittersPublicPayoffOffer,
  type GoodCrittersPublicSeat,
  type GoodCrittersResolveLog,
  type GoodCrittersState,
  type GoodCrittersStealEvent,
} from 'shared';
import { getAwaitingPlayerIds } from './rules.js';

function sanitizeStealForPublic(event: GoodCrittersStealEvent): GoodCrittersStealEvent {
  return { ...event, card: null };
}

function sanitizeResolveLog(
  log: GoodCrittersResolveLog | null,
  viewerId: string,
): GoodCrittersResolveLog | null {
  if (!log) return null;
  const canSee = (event: GoodCrittersStealEvent) =>
    viewerId === event.robberId || viewerId === event.targetId;
  return {
    ...log,
    steals: log.steals.map((e) => (canSee(e) ? e : sanitizeStealForPublic(e))),
    skim:
      log.skim == null
        ? null
        : log.skim.playerId === viewerId || log.skim.noop
          ? log.skim
          : { ...log.skim, card: null },
  };
}

function splitOfferCards(
  briber: GoodCrittersState['seats'][string],
  offer: GoodCrittersPayoffOffer,
): { loot: GoodCrittersLootCard[]; payoffs: GoodCrittersPayoffCard[] } {
  const loot: GoodCrittersLootCard[] = [];
  const payoffs: GoodCrittersPayoffCard[] = [];
  for (const cardId of offer.offeredCardIds) {
    const stashCard = briber.stash.find((c) => c.id === cardId);
    if (stashCard) {
      loot.push(stashCard);
      continue;
    }
    const payCard = briber.payoffCards.find((c) => c.id === cardId);
    if (payCard) payoffs.push(payCard);
  }
  return { loot, payoffs };
}

function toPublicOffer(
  briberId: string,
  offer: GoodCrittersPayoffOffer,
  briber: GoodCrittersState['seats'][string],
): GoodCrittersPublicPayoffOffer {
  const { loot, payoffs } = splitOfferCards(briber, offer);
  return {
    briberId,
    targetId: offer.targetId,
    side: offer.side,
    tokenIndex: offer.tokenIndex,
    payoffCount: payoffs.length,
    lootCount: loot.length,
  };
}

function toDetailOffer(
  briberId: string,
  offer: GoodCrittersPayoffOffer,
  briber: GoodCrittersState['seats'][string],
): GoodCrittersPayoffOfferDetail {
  const { loot, payoffs } = splitOfferCards(briber, offer);
  return {
    ...toPublicOffer(briberId, offer, briber),
    offeredLoot: loot,
    offeredPayoffs: payoffs,
  };
}

export function toPlayerView(state: GoodCrittersState, playerId: string): GoodCrittersPlayerView {
  const you = state.seats[playerId];
  if (!you) {
    throw new Error(`Player ${playerId} not in GoodCritters state`);
  }

  const gameOver = state.phase === 'game_over';
  const seats: GoodCrittersPublicSeat[] = state.playerOrder.map((id) => {
    const s = state.seats[id]!;
    const score = state.finalScores?.[id];
    return {
      id: s.id,
      name: s.name,
      critterId: s.critterId,
      stashCount: s.stash.length,
      payoffCount: s.payoffCards.length,
      threatTargetId: s.threatTargetId,
      lockedIn: s.lockedIn,
      revealedAction: s.revealedAction,
      assignedLoot: [...s.assignedLoot],
      isBoss: id === state.bossId,
      ...(gameOver && score ? { stash: [...score.stash], total: score.total } : {}),
    };
  });

  const publicPayoffOffers: GoodCrittersPublicPayoffOffer[] = [];
  const yourOutgoing: GoodCrittersPayoffOfferDetail[] = [];
  const incoming: GoodCrittersPayoffOfferDetail[] = [];

  for (const briberId of state.playerOrder) {
    const briber = state.seats[briberId]!;
    for (const offer of state.payoffOffers[briberId] ?? []) {
      publicPayoffOffers.push(toPublicOffer(briberId, offer, briber));
      if (briberId === playerId) {
        yourOutgoing.push(toDetailOffer(briberId, offer, briber));
      }
      if (offer.targetId === playerId) {
        incoming.push(toDetailOffer(briberId, offer, briber));
      }
    }
  }

  const awaiting = getAwaitingPlayerIds(state);
  const canAct = awaiting.includes(playerId);

  return {
    phase: state.phase,
    playerOrder: [...state.playerOrder],
    seats,
    options: { ...state.options },
    bossId: state.bossId,
    consecutiveBossRounds: state.consecutiveBossRounds,
    lootPileCount: state.lootPile.length,
    centerLoot: [...state.centerLoot],
    skipShowLootNextRound: state.skipShowLootNextRound,
    fuzzTriggered: state.fuzzTriggered,
    fuzzRevealed: state.fuzzTriggered || gameOver,
    resolveIndex: state.resolveIndex,
    resolveLog: sanitizeResolveLog(state.resolveLog, playerId),
    lastResolveLog: sanitizeResolveLog(state.lastResolveLog, playerId),
    resolveAckPending: [...state.resolveAckPending],
    publicPayoffOffers,
    lastEvent: state.lastEvent,
    round: state.round,
    result: state.result,
    you: {
      id: playerId,
      critterId: you.critterId,
      stash: [...you.stash],
      stashTotal: lootValueTotal(you.stash),
      payoffCards: [...you.payoffCards],
      selectedAction: you.selectedAction,
      lockedIn: you.lockedIn,
      threatTargetId: you.threatTargetId,
      payoffOffers: yourOutgoing,
      incomingPayoffOffers: incoming,
      payoffTokensAvailable: you.payoffTokensAvailable,
      canAct,
      privateSteals: [...(state.privateStealSight[playerId] ?? [])],
      hasAckedResolve: state.phase === 'resolve' && !state.resolveAckPending.includes(playerId),
    },
    awaitingPlayerIds: awaiting,
  };
}
