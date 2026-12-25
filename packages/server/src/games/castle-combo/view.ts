import {
  castleComboDefById,
  validCastleComboPlacements,
  type CastleComboCardDef,
  type CastleComboPlacedCard,
  type CastleComboPlayerSeat,
  type CastleComboPlayerView,
  type CastleComboPublicPlacedCard,
  type CastleComboPublicSeat,
  type CastleComboState,
} from 'shared';

function defOrThrow(id: string): CastleComboCardDef {
  return castleComboDefById(id);
}

function toPublicPlaced(
  card: CastleComboPlacedCard,
  revealFace: boolean,
): CastleComboPublicPlacedCard {
  if (!card.faceUp && !revealFace) {
    return {
      instanceId: card.instanceId,
      faceUp: false,
      x: card.x,
      y: card.y,
      purseGold: 0,
      defId: null,
      def: null,
    };
  }
  if (!card.faceUp) {
    // Viewer owns a face-down card: still hide face from themselves? Spec says faces of
    // face-down cards stay hidden from everyone including self for anti-leak fairness.
    return {
      instanceId: card.instanceId,
      faceUp: false,
      x: card.x,
      y: card.y,
      purseGold: 0,
      defId: null,
      def: null,
    };
  }
  const def = defOrThrow(card.defId);
  return {
    instanceId: card.instanceId,
    faceUp: true,
    x: card.x,
    y: card.y,
    purseGold: card.purseGold,
    defId: card.defId,
    def,
  };
}

function toPublicSeat(
  seat: CastleComboPlayerSeat,
  opts: { includeValidPlacements: boolean },
): CastleComboPublicSeat {
  return {
    id: seat.id,
    name: seat.name,
    gold: seat.gold,
    keys: seat.keys,
    turnsCompleted: seat.turnsCompleted,
    tableau: seat.tableau.map((c) => toPublicPlaced(c, false)),
    validPlacements: opts.includeValidPlacements
      ? validCastleComboPlacements(seat.tableau.map((c) => ({ x: c.x, y: c.y })))
      : undefined,
  };
}

export function toCastleComboPlayerView(
  state: CastleComboState,
  playerId: string,
): CastleComboPlayerView {
  const current = state.players[state.currentPlayerIndex]!;
  const isActive =
    current.id === playerId &&
    (state.phase === 'turn' || state.phase === 'ability') &&
    state.pendingRecruit == null
      ? false
      : current.id === playerId;

  const showPlacements =
    current.id === playerId &&
    state.phase === 'turn' &&
    state.turnStep === 'key_or_recruit' &&
    state.pendingRecruit == null;

  // Actually placements needed when recruiting — recruit action includes x,y in one step.
  // Expose valid placements whenever it's the active player's recruit step.
  const includeValidPlacements =
    current.id === playerId &&
    state.phase === 'turn' &&
    (state.turnStep === 'key_or_recruit' || state.turnStep === 'place_card');

  void isActive;
  void showPlacements;

  const players = state.players.map((seat) =>
    toPublicSeat(seat, {
      includeValidPlacements: includeValidPlacements && seat.id === playerId,
    }),
  );

  return {
    gameId: 'castle-combo',
    phase: state.phase,
    turnStep: state.turnStep,
    myId: playerId,
    currentPlayerId: current.id,
    keySpentThisTurn: state.keySpentThisTurn,
    messengerAt: state.messengerAt,
    messengerLocked: state.messengerLocked,
    castleDisplay: state.castleDisplay.map(defOrThrow),
    villageDisplay: state.villageDisplay.map(defOrThrow),
    castleDiscard: state.castleDiscard.map(defOrThrow),
    villageDiscard: state.villageDiscard.map(defOrThrow),
    castleDeckCount: state.castleDeck.length,
    villageDeckCount: state.villageDeck.length,
    removedLocations: [...state.removedLocations],
    players,
    pendingAbility: state.pendingAbility,
    pendingRecruit: state.pendingRecruit,
    scores: state.scores,
    winners: state.winners,
    result: state.result,
    lastEvent: state.lastEvent,
    eventSeq: state.eventSeq,
    motion: state.motion,
    history: state.history.slice(-40),
    you: players.find((p) => p.id === playerId) ?? null,
  };
}

export function awaitingCastleComboPlayerIds(state: CastleComboState): string[] {
  if (state.phase === 'game_over') return [];
  if (state.phase === 'end_gold_alloc') {
    return state.players.map((p) => p.id);
  }
  if (state.pendingAbility) {
    return [state.pendingAbility.playerId];
  }
  const current = state.players[state.currentPlayerIndex];
  return current ? [current.id] : [];
}
