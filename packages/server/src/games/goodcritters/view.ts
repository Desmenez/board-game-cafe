import {
  lootValueTotal,
  type GoodCrittersPlayerView,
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
  const canSee = (event: GoodCrittersStealEvent) => {
    if (event.via === 'rob') {
      return viewerId === event.robberId || viewerId === event.targetId;
    }
    return viewerId === event.robberId || viewerId === event.targetId;
  };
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
      payoffOffers: [...(state.payoffOffers[playerId] ?? [])],
      payoffTokensAvailable: you.payoffTokensAvailable,
      canAct,
      privateSteals: [...(state.privateStealSight[playerId] ?? [])],
    },
    awaitingPlayerIds: awaiting,
  };
}
