import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DndContext,
  DragOverlay,
  type DragEndEvent,
  type DragStartEvent,
  KeyboardSensor,
  PointerSensor,
  pointerWithin,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { arrayMove, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import type {
  ExplodingKittensAction,
  ExplodingKittensCard,
  ExplodingKittensCardType,
  ExplodingKittensPlayerView,
} from 'shared';
import {
  allowsAnyTitleCombos,
  isCatCard,
  isNowCardType,
  validateFiveDistinctCatCombo,
  validateSameCatCombo,
  validateSameTitlePair,
  validateSameTitleTriple,
} from 'shared';
import { Layers, Redo2, Undo2 } from 'lucide-react';
import { Button } from '../../components/ui';
import {
  ActionBar,
  EventFeed,
  GameDialog,
  GameTable,
  GameTopBar,
  TurnBanner,
  fly,
  flyAnchor,
  seatAnchor,
  useFlightsOnChange,
} from '../../components/game-kit';
import { cn } from '../../utils/cn';
import {
  DrawToHand,
  withHandSorting,
  PlayerHand,
  PLAYER_HAND_DOCK_PEEK_RESERVE_PX,
  PLAYER_HAND_DOCK_RESERVE_PX,
  useLockBodyScroll,
  useNewlyDrawnCardIds,
  usePlayDragSensors,
} from '../../components/player-hand';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import { fireDefuseDrawConfetti } from '../../utils/winCelebration';
import { EkTopThreeModal } from './components/EkTopThreeModal';
import { EkDiscardPlayDropzone } from './components/EkDiscardPlayDropzone';
import { EkNoticeModals } from './components/EkNoticeModals';
import { EkExplosionReveal } from './components/EkExplosionReveal';
import { EkSeats } from './components/EkSeats';
import { EkGameOverModal } from './components/EkGameOverModal';
import { EkReactionModal } from './components/EkReactionModal';
import { EkBarkingShowModal } from './components/EkBarkingShowModal';
import { EkTargetPickModals, type PlayTargetModalState } from './components/EkTargetPickModals';
import { EkFavorGiveModal } from './components/EkFavorGiveModal';
import { EkPhasePromptModals } from './components/EkPhasePromptModals';
import { DeckStack } from '../../components/deck-stack';
import { CARD_BACK_URL, CARD_IMAGE, CARD_LABEL } from './lib/cardMeta';
import { getReactionOneLiner } from './lib/reactionOneLiner';
import { EK_ANCHOR } from './lib/ekAnchors';
import { buildEkSeats } from './lib/ekSeats';
import { useEkLog } from './lib/useEkLog';
import './ek-table.css';
import './exploding-kittens.css';

interface Props {
  gameState: ExplodingKittensPlayerView;
  myId: string;
  sendAction: (action: ExplodingKittensAction) => void;
  onLeave: () => void;
  /** เฉพาะหัวห้อง — เริ่มรอบใหม่ในห้องเดิม */
  onRestart?: () => void;
}

/** โหมด reaction — ไม่เลือก Nope/ผ่าน ภายในเวลานี้จะส่งผ่านอัตโนมัติ */
const REACTION_AUTO_PASS_MS = 10_000;

function canPlayAsSingle(type: ExplodingKittensCardType): boolean {
  return [
    'attack',
    'attack_of_the_dead',
    'targeted_attack',
    'skip',
    'shuffle',
    'shuffle_now',
    'see_future',
    'see_future_5x',
    'alter_future',
    'alter_future_5x',
    'draw_from_bottom',
    'favor',
    'alter_future_now',
    'share_future_3x',
    'super_skip',
    'personal_attack_3x',
    'bury',
    'potluck',
    'tower_of_power',
    'ill_take_that',
    'barking_kitten',
    'swap_top_bottom',
    'garbage_collection',
    'catomic_bomb',
    'curse_of_the_cat_butt',
    'mark',
    'reverse',
    'clone',
    'dig_deeper',
    'clairvoyance',
    'feed_the_dead',
    'grave_robber',
  ].includes(type);
}

/** prefix 1–4 cards while selecting a 5-distinct-cat combo (no non-feral duplicates) */
function fiveDistinctCatPrefix(cards: { type: ExplodingKittensCardType }[]): boolean {
  const n = cards.length;
  if (n < 1 || n > 4) return false;
  if (!cards.every((c) => isCatCard(c.type))) return false;
  const nonFeral = cards.filter((c) => c.type !== 'feral_cat').map((c) => c.type);
  return new Set(nonFeral).size === nonFeral.length;
}

function isBarkingPairCards(cards: { type: ExplodingKittensCardType }[]): boolean {
  return cards.length === 2 && cards.every((c) => c.type === 'barking_kitten');
}

function selectionIsPlayable(
  cards: { type: ExplodingKittensCardType }[],
  gs: ExplodingKittensPlayerView,
): boolean {
  const n = cards.length;
  if (n === 0) return false;
  if (n === 1) {
    const t = cards[0].type;
    if (t === 'bury' && gs.illTakeActorOnMe) return false;
    /** Barking หน้าโต๊ะ + ใบในมือ → เล่นเป็นคู่เลือกเป้าหมาย */
    if (t === 'barking_kitten' && gs.barkingLonerPlayerId === gs.me.id) return true;
    if (!gs.me.alive) return isNowCardType(t);
    return canPlayAsSingle(t) || t === 'favor' || t === 'targeted_attack';
  }
  if (!gs.me.alive) return false;
  if (n === 2) {
    if (isBarkingPairCards(cards)) return true;
    if (allowsAnyTitleCombos(gs.mode) && validateSameTitlePair(cards)) return true;
    return validateSameCatCombo(cards);
  }
  if (n === 3) {
    if (allowsAnyTitleCombos(gs.mode) && validateSameTitleTriple(cards)) return true;
    return validateSameCatCombo(cards);
  }
  if (n === 5) return validateFiveDistinctCatCombo(cards);
  return false;
}

function selectionIsValidPrefix(
  cards: { type: ExplodingKittensCardType }[],
  gs: ExplodingKittensPlayerView,
): boolean {
  const n = cards.length;
  if (n === 0) return true;
  if (n === 1) {
    const t = cards[0].type;
    if (t === 'nope' || t === 'defuse' || t === 'exploding_kitten' || t === 'zombie_kitten')
      return false;
    if (canPlayAsSingle(t) || t === 'favor' || t === 'targeted_attack') return true;
    if (isCatCard(t)) return true;
    if (allowsAnyTitleCombos(gs.mode)) return true;
    return false;
  }
  if (n === 2) {
    if (cards.every((c) => c.type === 'barking_kitten')) return true;
    if (allowsAnyTitleCombos(gs.mode) && validateSameTitlePair(cards)) return true;
    if (!cards.every((c) => isCatCard(c.type))) return false;
    return validateSameCatCombo(cards) || fiveDistinctCatPrefix(cards);
  }
  if (n === 3) {
    if (allowsAnyTitleCombos(gs.mode) && validateSameTitleTriple(cards)) return true;
    if (!cards.every((c) => isCatCard(c.type))) return false;
    return validateSameCatCombo(cards) || fiveDistinctCatPrefix(cards);
  }
  if (n === 4) {
    if (!cards.every((c) => isCatCard(c.type))) return false;
    return fiveDistinctCatPrefix(cards);
  }
  if (n === 5) {
    if (!cards.every((c) => isCatCard(c.type))) return false;
    return validateFiveDistinctCatCombo(cards);
  }
  return false;
}

const PLAY_FLY_MS = 1100;
const DRAW_FLY_MS = 1100;
const PASS_FLY_MS = 1200;

function cardBack() {
  return <img className="ek-fly" src={CARD_BACK_URL} alt="" />;
}

/** Cards that changed hands or piles since the last state: send each one through the air. */
function ekFlights(
  prev: ExplodingKittensPlayerView,
  next: ExplodingKittensPlayerView,
  myId: string,
  skipMyPlay: boolean,
) {
  const spot = (id: string) => (id === myId ? [EK_ANCHOR.hand, seatAnchor(id)] : seatAnchor(id));
  const losers: string[] = [];
  const gainers: string[] = [];
  for (const player of next.players) {
    const before = prev.players.find((item) => item.id === player.id);
    if (!before) continue;
    if (player.handCount < before.handCount) losers.push(player.id);
    if (player.handCount > before.handCount) gainers.push(player.id);
  }
  const played = next.discardCount - prev.discardCount;
  const drawn = prev.drawPileCount - next.drawPileCount;

  if (played > 0) {
    const actor = losers[0] ?? prev.currentPlayerId;
    if (!(actor === myId && skipMyPlay)) {
      const types = next.discardHistory.slice(0, Math.min(played, 3)).reverse();
      types.forEach((type, index) => {
        const last = index === types.length - 1;
        fly({
          node: <img className="ek-fly" src={CARD_IMAGE[type]} alt="" />,
          from: spot(actor),
          to: EK_ANCHOR.discard,
          size: 'to',
          duration: PLAY_FLY_MS,
          delay: index * 160,
          fade: false,
          pulse: last,
          reveal: last ? 'place' : false,
        });
      });
    }
    return;
  }

  if (drawn > 0) {
    // My own draw is animated by the hand itself.
    for (const id of gainers) {
      if (id === myId) continue;
      fly({ node: cardBack(), from: EK_ANCHOR.deck, to: seatAnchor(id), duration: DRAW_FLY_MS });
    }
    return;
  }

  if (drawn < 0) {
    // A card went back into the deck (a defused kitten, a buried card).
    const actor = losers[0] ?? prev.currentPlayerId;
    fly({
      node: cardBack(),
      from: spot(actor),
      to: EK_ANCHOR.deck,
      size: 'to',
      duration: PASS_FLY_MS,
    });
    return;
  }

  // Cards handed from one player to another: a steal, a favour.
  losers.forEach((from, index) => {
    const to = gainers[index] ?? gainers[0];
    if (!to) return;
    fly({
      node: <img className="ek-fly ek-fly--pass" src={CARD_BACK_URL} alt="" />,
      from: spot(from),
      to: spot(to),
      duration: PASS_FLY_MS,
    });
  });
}

export function ExplodingKittensGame({
  gameState: gs,
  myId,
  sendAction,
  onLeave,
  onRestart,
}: Props) {
  const [seenStealNoticeId, setSeenStealNoticeId] = useState<number | null>(null);
  const [showStealPopup, setShowStealPopup] = useState(false);
  const [seenThreeClaimNoticeId, setSeenThreeClaimNoticeId] = useState<number | null>(null);
  const [showThreeClaimPopup, setShowThreeClaimPopup] = useState(false);
  const [seenFiveCatsDiscardPickNoticeId, setSeenFiveCatsDiscardPickNoticeId] = useState<
    number | null
  >(null);
  const [showFiveCatsDiscardPickPopup, setShowFiveCatsDiscardPickPopup] = useState(false);
  const [selectedPlayIds, setSelectedPlayIds] = useState<string[]>([]);
  const [playTargetModal, setPlayTargetModal] = useState<PlayTargetModalState | null>(null);
  const [alterOrder, setAlterOrder] = useState<number[]>([0, 1, 2]);
  const [showDiscardModal, setShowDiscardModal] = useState(false);
  const [handOrganizeMode, setHandOrganizeMode] = useState(false);
  const [handDragCardId, setHandDragCardId] = useState<string | null>(null);
  const [deckShuffleTick, setDeckShuffleTick] = useState(0);
  const [reactionPassEndsAt, setReactionPassEndsAt] = useState<number | null>(null);
  const [, setReactionCountdownTick] = useState(0);
  const [drawFromRect, setDrawFromRect] = useState<DOMRect | null>(null);
  const drawPileRef = useRef<HTMLDivElement>(null);
  const [seeFutureModalOpen, setSeeFutureModalOpen] = useState(false);
  const seeFuturePeekKey = gs.seenTopCards?.join('|') ?? '';
  const [shareFutureModalOpen, setShareFutureModalOpen] = useState(false);
  const shareFuturePeekKey = gs.shareFuturePeek?.top3.join('|') ?? '';
  /** จั่วแล้วโชว์มุมล่างขวา: snap → shown → leave แล้ว ack อัตโนมัติ */
  const [drawRevealAnim, setDrawRevealAnim] = useState<'off' | 'snap' | 'shown' | 'leave'>('off');
  const drawRevealKey = gs.drawReveal ? `${gs.drawReveal.type}:${gs.myHand.length}` : null;
  const isMyTurn = gs.currentPlayerId === myId;
  const aliveCount = gs.players.filter((p) => p.alive).length;
  const aliveOpponents = gs.players.filter((p) => p.id !== myId && p.alive);
  const stealPairTargets = aliveOpponents.filter(
    (p) => p.handCount > 0 || (gs.towerWearerId === p.id && (gs.towerStashCount ?? 0) > 0),
  );
  const favorTargetOptions = aliveOpponents.filter((p) => p.handCount > 0);
  const illTakeTargetOptions = aliveOpponents.filter(
    (p) => !(gs.illTakeBlockedTargets ?? []).includes(p.id),
  );
  const me = gs.players.find((p) => p.id === myId);
  const ekMainTurn = gs.phase === 'turn' && isMyTurn && Boolean(me?.alive);
  useYourTurnToast(ekMainTurn, gs.phase !== 'game_over');
  const pa = gs.pendingAction;
  const reactionOneLiner = pa ? getReactionOneLiner(gs) : '';
  const log = useEkLog(gs);
  /** A card I dragged onto the discard pile is already there: no second flight for it. */
  const droppedPlay = useRef(false);
  useFlightsOnChange(gs, (prev, next) => {
    const skip = droppedPlay.current;
    droppedPlay.current = false;
    ekFlights(prev, next, myId, skip);
  });

  const barkingShow = gs.barkingKittenShow;
  const hasAckedBarkingShow = Boolean(barkingShow?.acknowledgedBy.includes(myId));
  const canDrawCard =
    Boolean(me?.alive) &&
    gs.drawPileCount > 0 &&
    !gs.drawReveal &&
    ((gs.phase === 'turn' && isMyTurn) ||
      (gs.phase === 'bury_draw' && gs.buryDrawPlayerId === myId));

  const startDraw = () => {
    if (!canDrawCard) return;
    sendAction({ type: 'draw_card' });
  };

  const tablePlaySensors = usePlayDragSensors();

  const hasNope = gs.myHand.some((c) => c.type === 'nope');
  const blockedNopeSelfAction = Boolean(pa && myId === pa.actorId && pa.nopeCount === 0);
  const blockedNopeOwnChain = Boolean(pa && myId === pa.lastNopePlayerId);
  const canReactNope =
    gs.phase === 'reaction' &&
    hasNope &&
    Boolean(me) &&
    !blockedNopeSelfAction &&
    !blockedNopeOwnChain;
  const hasPassedReaction =
    gs.phase === 'reaction' && (gs.pendingAction?.passedBy.includes(myId) ?? false);

  const showReactionActions =
    gs.phase === 'reaction' && pa && !(pa.actorId === myId && pa.nopeCount === 0);

  /** คนตายยัง Nope/Pass ได้ใน ZK — ไม่ auto-pass */
  const needsReactionAutoPass = showReactionActions && !hasPassedReaction && Boolean(me?.alive);

  const reactionSessionKey = useMemo(() => {
    if (gs.phase !== 'reaction' || !gs.pendingAction) return '';
    const p = gs.pendingAction;
    return `${p.actorId}:${p.type}:${p.nopeCount}:${p.passedBy.join(',')}:${p.lastNopePlayerId ?? ''}`;
  }, [gs.phase, gs.pendingAction]);

  const reactionRemainingMs =
    needsReactionAutoPass && reactionPassEndsAt != null
      ? Math.max(0, reactionPassEndsAt - Date.now())
      : needsReactionAutoPass
        ? REACTION_AUTO_PASS_MS
        : 0;
  const reactionCountdownFrac = Math.min(1, reactionRemainingMs / REACTION_AUTO_PASS_MS);

  const selectedPlayCards = selectedPlayIds
    .map((id) => gs.myHand.find((c) => c.id === id))
    .filter((c): c is { id: string; type: ExplodingKittensCardType } => Boolean(c));
  const handSelectNowOnly =
    gs.phase === 'turn' && ((!isMyTurn && Boolean(me?.alive)) || Boolean(me && !me.alive));
  const handSelectActive = gs.phase === 'turn' && Boolean(me) && (isMyTurn || handSelectNowOnly);
  const canPlayNowInterrupt =
    handSelectNowOnly &&
    selectedPlayCards.length === 1 &&
    isNowCardType(selectedPlayCards[0]!.type) &&
    (selectedPlayCards[0]!.type !== 'alter_future_now' || gs.drawPileCount >= 3);
  const canPlaySelected =
    (Boolean(me?.alive) &&
      ((gs.phase === 'turn' && isMyTurn && selectionIsPlayable(selectedPlayCards, gs)) ||
        canPlayNowInterrupt)) ||
    (Boolean(me && !me.alive) && canPlayNowInterrupt);

  const illTakeBlocksBury = Boolean(gs.illTakeActorOnMe);
  const isBlind = gs.blindPlayerId === myId;

  /** ลำดับการ์ดในมือ (เฉพาะฝั่ง client — จัดเรียงลากวางตอนไม่ได้เลือกเล่นการ์ด) */
  const [handDisplayOrder, setHandDisplayOrder] = useState<string[]>([]);
  useEffect(() => {
    const ids = gs.myHand.map((c) => c.id);
    setHandDisplayOrder((prev) => {
      if (prev.length === 0) return ids;
      const idSet = new Set(ids);
      const kept = prev.filter((id) => idSet.has(id));
      const newcomers = ids.filter((id) => !kept.includes(id));
      return [...kept, ...newcomers];
    });
  }, [gs.myHand]);

  const orderedHand = useMemo((): ExplodingKittensCard[] => {
    const map = new Map(gs.myHand.map((c) => [c.id, c]));
    if (handDisplayOrder.length === 0) return gs.myHand;
    return handDisplayOrder
      .map((id) => map.get(id))
      .filter((c): c is ExplodingKittensCard => c != null);
  }, [gs.myHand, handDisplayOrder]);

  const canReorderHand = Boolean(me?.alive) && gs.myHand.length > 1;

  const handCardIds = useMemo(() => orderedHand.map((c) => c.id), [orderedHand]);
  const newlyDrawnIds = useNewlyDrawnCardIds(handCardIds);

  const catComboBuilding = useMemo(() => {
    if (selectedPlayCards.length === 0) return false;
    if (selectedPlayCards.length === 1) {
      const t = selectedPlayCards[0]!.type;
      if (canPlayAsSingle(t) && t !== 'barking_kitten') return false;
      if (t === 'favor' || t === 'targeted_attack') return false;
      if (t === 'barking_kitten' && gs.barkingLonerPlayerId === gs.me.id) return false;
      return isCatCard(t);
    }
    if (selectionIsPlayable(selectedPlayCards, gs)) return false;
    return selectedPlayCards.every((c) => isCatCard(c.type));
  }, [gs, selectedPlayCards]);

  const handDragMode =
    handOrganizeMode && canReorderHand
      ? ('reorder' as const)
      : handSelectActive && isMyTurn && !handSelectNowOnly && !catComboBuilding
        ? ('play' as const)
        : ('none' as const);

  const showHandDock = orderedHand.length > 0;
  const handDockPeek = showHandDock && !handOrganizeMode;
  const isHandDragging = handDragCardId !== null;
  useLockBodyScroll(isHandDragging);

  const handDragCard = useMemo(() => {
    if (!handDragCardId) return null;
    return orderedHand.find((c) => c.id === handDragCardId) ?? null;
  }, [handDragCardId, orderedHand]);

  const discardPlayZoneActive =
    handDragMode === 'play' &&
    handDragCard != null &&
    selectionIsPlayable([handDragCard], gs) &&
    selectedPlayIds.length <= 1 &&
    (selectedPlayIds.length === 0 || selectedPlayIds[0] === handDragCard.id);

  const disabledHandCardIds = useMemo(() => {
    if (!handSelectActive || handOrganizeMode || isBlind) {
      return orderedHand.map((c) => c.id);
    }
    return orderedHand
      .filter((c) => {
        if (
          c.type === 'nope' ||
          c.type === 'defuse' ||
          c.type === 'exploding_kitten' ||
          c.type === 'streaking_kitten'
        ) {
          return true;
        }
        if (c.type === 'bury' && illTakeBlocksBury) return true;
        if (handSelectNowOnly && !isNowCardType(c.type)) return true;
        if (c.type === 'alter_future_now' && gs.drawPileCount < 3) return true;
        if (c.type === 'zombie_kitten') return true;
        return false;
      })
      .map((c) => c.id);
  }, [
    gs.drawPileCount,
    handOrganizeMode,
    handSelectActive,
    handSelectNowOnly,
    illTakeBlocksBury,
    isBlind,
    orderedHand,
  ]);

  useEffect(() => {
    if (handSelectActive && isMyTurn) setHandOrganizeMode(false);
  }, [handSelectActive, isMyTurn]);

  useEffect(() => {
    setHandDragCardId(null);
  }, [gs.phase, gs.currentPlayerId, isMyTurn]);

  const onHandReorder = useCallback((orderedIds: string[]) => {
    setHandDisplayOrder(orderedIds);
  }, []);

  const playCardsFromHand = useCallback(
    (cards: { id: string; type: ExplodingKittensCardType }[]) => {
      const n = cards.length;
      if (n === 1) {
        if (cards[0]!.type === 'barking_kitten' && gs.barkingLonerPlayerId === gs.me.id) {
          setPlayTargetModal({ kind: 'barking_loner_pair', cardId: cards[0]!.id });
          return;
        }
        sendAction({ type: 'play_card', cardId: cards[0]!.id });
        setSelectedPlayIds([]);
        return;
      }
      if (n === 2 && isBarkingPairCards(cards)) {
        setPlayTargetModal({ kind: 'barking_pair', cardIdA: cards[0]!.id, cardIdB: cards[1]!.id });
        return;
      }
      if (n === 2) {
        setPlayTargetModal({ kind: 'pair', cardIdA: cards[0]!.id, cardIdB: cards[1]!.id });
        return;
      }
      if (n === 3) {
        setPlayTargetModal({
          kind: 'three',
          cardIdA: cards[0]!.id,
          cardIdB: cards[1]!.id,
          cardIdC: cards[2]!.id,
          step: 'target',
        });
        return;
      }
      if (n === 5) {
        sendAction({
          type: 'play_five_cats',
          cardIds: [cards[0]!.id, cards[1]!.id, cards[2]!.id, cards[3]!.id, cards[4]!.id],
        });
        setSelectedPlayIds([]);
      }
    },
    [gs.barkingLonerPlayerId, gs.me.id, sendAction],
  );

  const playDraggedToDiscard = useCallback(
    (cardId: string) => {
      if (!handSelectActive || handSelectNowOnly || !isMyTurn) return;
      if (selectedPlayIds.length >= 2) return;
      if (selectedPlayIds.length === 1 && selectedPlayIds[0] !== cardId) return;
      const card = gs.myHand.find((c) => c.id === cardId);
      if (!card) return;
      if (!selectionIsPlayable([card], gs)) return;
      droppedPlay.current = true;
      playCardsFromHand([card]);
    },
    [gs, handSelectActive, handSelectNowOnly, isMyTurn, playCardsFromHand, selectedPlayIds],
  );

  const onTableDragStart = useCallback((event: DragStartEvent) => {
    const id = String(event.active.id);
    if (id.startsWith('hand-')) setHandDragCardId(id.slice('hand-'.length));
  }, []);

  const onTableDragEnd = useCallback(
    (event: DragEndEvent) => {
      setHandDragCardId(null);
      const activeId = String(event.active.id);
      const overId = event.over ? String(event.over.id) : '';
      if (activeId.startsWith('hand-') && overId === 'ek-discard-play-zone') {
        playDraggedToDiscard(activeId.slice('hand-'.length));
      }
    },
    [playDraggedToDiscard],
  );

  const alterFutureDndSensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const onAlterFutureDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = Number(active.id);
    const newIndex = Number(over.id);
    setAlterOrder((prev) => {
      if (
        !Number.isInteger(oldIndex) ||
        !Number.isInteger(newIndex) ||
        oldIndex < 0 ||
        newIndex < 0 ||
        oldIndex >= prev.length ||
        newIndex >= prev.length
      ) {
        return prev;
      }
      return arrayMove(prev, oldIndex, newIndex);
    });
  };

  const toggleHandSelect = (cardId: string) => {
    if (!handSelectActive) return;
    const card = gs.myHand.find((c) => c.id === cardId);
    if (!card) return;
    if (card.type === 'nope' || card.type === 'defuse' || card.type === 'exploding_kitten') {
      return;
    }
    if (card.type === 'bury' && gs.illTakeActorOnMe) return;

    /** นอกเทิร์น / คนตาย — เลือกได้เฉพาะการ์ด NOW */
    if (handSelectNowOnly) {
      if (!isNowCardType(card.type)) return;
      if (card.type === 'alter_future_now' && gs.drawPileCount < 3) return;
      setSelectedPlayIds((prev) => (prev.length === 1 && prev[0] === cardId ? [] : [cardId]));
      return;
    }

    /** Barking อยู่ใน canPlayAsSingle แต่ต้องเลือกได้ 2 ใบ — ห้ามเข้าโหมด effect ใบเดียว */
    const clickedIsBarking = card.type === 'barking_kitten';
    const clickedIsEffect = canPlayAsSingle(card.type) && !clickedIsBarking;
    const clickedIsCat = isCatCard(card.type);

    setSelectedPlayIds((prev) => {
      const prevCards = prev
        .map((id) => gs.myHand.find((c) => c.id === id))
        .filter((c): c is { id: string; type: ExplodingKittensCardType } => Boolean(c));
      const prevHadEffect = prevCards.some(
        (c) => canPlayAsSingle(c.type) && c.type !== 'barking_kitten',
      );

      // Barking Kitten คู่ — เลือกได้ 2 ใบแล้วกดเล่น (ต้องมาก่อน effect ใบเดียว)
      if (clickedIsBarking) {
        if (prevHadEffect) return [cardId];
        if (prev.length === 1 && prev[0] === cardId) return [];
        if (prev.length === 0) return [cardId];
        if (prev.length === 1) {
          const p0 = gs.myHand.find((c) => c.id === prev[0]);
          if (p0?.type === 'barking_kitten' && prev[0] !== cardId) return [prev[0], cardId];
          return [cardId];
        }
        if (prev.length === 2) {
          return prev.includes(cardId) ? prev.filter((id) => id !== cardId) : prev;
        }
        return [cardId];
      }

      // การ์ด effect (เล่นใบเดียว): แตะใบอื่นแทนที่ทันที — แตะใบเดิมซ้ำ = ยกเลิก
      if (clickedIsEffect) {
        if (prev.length === 1 && prev[0] === cardId) return [];
        return [cardId];
      }

      // การ์ดแมว: ถ้าเคยเลือก effect อยู่ ให้ล้างแล้วเริ่มจากแมวใบนี้
      if (clickedIsCat) {
        if (prevHadEffect) {
          return [cardId];
        }
        if (prev.includes(cardId)) {
          return prev.filter((id) => id !== cardId);
        }
        const nextIds = [...prev, cardId];
        const nextCards = nextIds
          .map((id) => gs.myHand.find((c) => c.id === id))
          .filter((c): c is { id: string; type: ExplodingKittensCardType } => Boolean(c));
        if (!selectionIsValidPrefix(nextCards, gs)) return prev;
        return nextIds;
      }

      return prev;
    });
  };

  const confirmPlaySelected = () => {
    if (!canPlaySelected) return;
    playCardsFromHand(selectedPlayCards);
  };

  const confirmPairTarget = (targetId: string) => {
    if (playTargetModal?.kind !== 'pair') return;
    sendAction({
      type: 'play_pair',
      cardIdA: playTargetModal.cardIdA,
      cardIdB: playTargetModal.cardIdB,
      targetId,
    });
    setPlayTargetModal(null);
    setSelectedPlayIds([]);
  };

  const confirmBarkingPairTarget = (targetId: string) => {
    if (playTargetModal?.kind !== 'barking_pair') return;
    sendAction({
      type: 'play_barking_pair',
      cardIdA: playTargetModal.cardIdA,
      cardIdB: playTargetModal.cardIdB,
      targetId,
    });
    setPlayTargetModal(null);
    setSelectedPlayIds([]);
  };

  const confirmBarkingLonerPairTarget = (targetId: string) => {
    if (playTargetModal?.kind !== 'barking_loner_pair') return;
    sendAction({
      type: 'play_barking_table_pair',
      cardId: playTargetModal.cardId,
      targetId,
    });
    setPlayTargetModal(null);
    setSelectedPlayIds([]);
  };

  const confirmThreeClaim = (targetId: string, requestedType: ExplodingKittensCardType) => {
    if (playTargetModal?.kind !== 'three') return;
    sendAction({
      type: 'play_three_claim',
      cardIdA: playTargetModal.cardIdA,
      cardIdB: playTargetModal.cardIdB,
      cardIdC: playTargetModal.cardIdC,
      targetId,
      requestedType,
    });
    setPlayTargetModal(null);
    setSelectedPlayIds([]);
  };

  const reactNope = () => {
    const nopeCard = gs.myHand.find((c) => c.type === 'nope');
    if (!nopeCard) return;
    sendAction({ type: 'react_nope', cardId: nopeCard.id });
  };

  useEffect(() => {
    const handSet = new Set(gs.myHand.map((c) => c.id));
    setSelectedPlayIds((prev) => prev.filter((id) => handSet.has(id)));
    setPlayTargetModal((pm) => {
      if (!pm) return null;
      if (pm.kind === 'pair' || pm.kind === 'barking_pair') {
        return handSet.has(pm.cardIdA) && handSet.has(pm.cardIdB) ? pm : null;
      }
      if (pm.kind === 'barking_loner_pair') {
        return handSet.has(pm.cardId) ? pm : null;
      }
      if (pm.kind === 'three') {
        return handSet.has(pm.cardIdA) && handSet.has(pm.cardIdB) && handSet.has(pm.cardIdC)
          ? pm
          : null;
      }
      return null;
    });
  }, [gs.myHand]);

  /** เคลียร์การเลือกเล่นจากมือเมื่อออกจากเทิร์นปกติ — แต่ห้ามเคลียร์ตอนนอกเทิร์นที่ยังเล่น Alter the Future NOW ได้ (กองจั่ว ≥ 3) */
  useEffect(() => {
    if (gs.phase !== 'turn') {
      setSelectedPlayIds([]);
      setPlayTargetModal(null);
      return;
    }
    if (!isMyTurn) {
      const allowAlterNowOffTurn = gs.drawPileCount >= 3;
      if (!allowAlterNowOffTurn) {
        setSelectedPlayIds([]);
        setPlayTargetModal(null);
      }
    }
  }, [gs.phase, isMyTurn, gs.drawPileCount]);

  const gameOverRanking = useMemo(() => {
    if (gs.phase !== 'game_over' || !gs.eliminationOrder?.length) return [];
    return [...gs.eliminationOrder].reverse().map((playerId, i) => ({
      playerId,
      place: i + 1,
      name: gs.players.find((p) => p.id === playerId)?.name ?? playerId,
    }));
  }, [gs.phase, gs.eliminationOrder, gs.players]);

  useEffect(() => {
    if (gs.lastEvent?.includes('สับกองการ์ด')) {
      setDeckShuffleTick((n) => n + 1);
    }
  }, [gs.lastEvent]);

  useEffect(() => {
    if (!needsReactionAutoPass || !reactionSessionKey) {
      setReactionPassEndsAt(null);
      return;
    }
    const ends = Date.now() + REACTION_AUTO_PASS_MS;
    setReactionPassEndsAt(ends);
    const iv = window.setInterval(() => setReactionCountdownTick((x) => x + 1), 100);
    const t = window.setTimeout(() => {
      sendAction({ type: 'react_pass' });
    }, REACTION_AUTO_PASS_MS);
    return () => {
      window.clearInterval(iv);
      window.clearTimeout(t);
      setReactionPassEndsAt(null);
    };
  }, [needsReactionAutoPass, reactionSessionKey, sendAction]);

  useEffect(() => {
    if (gs.drawReveal?.type !== 'defuse') return;
    fireDefuseDrawConfetti();
  }, [gs.drawReveal?.type]);

  useEffect(() => {
    if (!drawRevealKey || !gs.drawReveal) {
      setDrawRevealAnim('off');
      return;
    }
    setDrawRevealAnim('snap');
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => setDrawRevealAnim('shown'));
    });
    const tLeave = window.setTimeout(() => setDrawRevealAnim('leave'), 1500);
    const tAck = window.setTimeout(() => {
      sendAction({ type: 'acknowledge_draw_reveal' });
    }, 2000);
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      window.clearTimeout(tLeave);
      window.clearTimeout(tAck);
    };
  }, [drawRevealKey, gs.drawReveal, sendAction]);

  useEffect(() => {
    if (!seeFuturePeekKey) return;
    setSeeFutureModalOpen(true);
  }, [seeFuturePeekKey]);

  useEffect(() => {
    if (!shareFuturePeekKey) {
      setShareFutureModalOpen(false);
      return;
    }
    setShareFutureModalOpen(true);
  }, [shareFuturePeekKey]);

  useEffect(() => {
    const notice = gs.stealNotice;
    if (!notice) return;
    if (seenStealNoticeId === notice.id) return;
    setSeenStealNoticeId(notice.id);
    setShowStealPopup(true);
  }, [gs.stealNotice, seenStealNoticeId]);

  useEffect(() => {
    if (!showStealPopup || !gs.stealNotice) return;
    // Spectators (non-involved players) don't see the stolen card type;
    // auto-dismiss their popup so flow stays fast.
    if (gs.stealNotice.cardType !== undefined) return;
    const t = window.setTimeout(() => setShowStealPopup(false), 2500);
    return () => window.clearTimeout(t);
  }, [showStealPopup, gs.stealNotice]);

  useEffect(() => {
    const notice = gs.threeClaimNotice;
    if (!notice) return;
    if (seenThreeClaimNoticeId === notice.id) return;
    setSeenThreeClaimNoticeId(notice.id);
    setShowThreeClaimPopup(true);
  }, [gs.threeClaimNotice, seenThreeClaimNoticeId]);

  useEffect(() => {
    const notice = gs.fiveCatsDiscardPickNotice;
    if (!notice) return;
    if (seenFiveCatsDiscardPickNoticeId === notice.id) return;
    setSeenFiveCatsDiscardPickNoticeId(notice.id);
    setShowFiveCatsDiscardPickPopup(true);
  }, [gs.fiveCatsDiscardPickNotice, seenFiveCatsDiscardPickNoticeId]);

  useEffect(() => {
    if (!gs.alterFuturePrompt) return;
    const n = gs.alterFuturePrompt.topCards.length;
    setAlterOrder(Array.from({ length: n }, (_, i) => i));
  }, [gs.alterFuturePrompt?.playerId, gs.alterFuturePrompt?.topCards.length]);

  const modeLabel =
    gs.mode === 'zombie_kittens'
      ? gs.mixBase === 'none'
        ? 'Zombie Kittens'
        : `Zombie Apocalypse · ${gs.mixBase === 'party_pack' ? 'Party' : 'Original'}`
      : gs.mode === 'party_pack'
        ? 'Party Pack'
        : 'Original';

  const over = gs.phase === 'game_over';
  const myBuryDraw = gs.phase === 'bury_draw' && gs.buryDrawPlayerId === myId;
  const pendingMine = gs.pendingTurnsForCurrent > 1 ? ` · อีก ${gs.pendingTurnsForCurrent} ตา` : '';

  let turnTone: 'you' | 'other' | 'waiting' = 'other';
  let turnText = `ตาของ ${gs.currentPlayerName}${pendingMine}`;
  if (over) {
    turnTone = 'waiting';
    turnText = gs.winnerName ? `${gs.winnerName} ชนะ` : 'เกมจบแล้ว';
  } else if (gs.phase === 'reaction') {
    turnTone = 'waiting';
    turnText = 'รอทุกคนตอบ — Nope หรือผ่าน';
  } else if (ekMainTurn) {
    turnTone = 'you';
    turnText = `ตาคุณ — เล่นการ์ดหรือจั่วเพื่อจบตา${pendingMine}`;
  } else if (myBuryDraw) {
    turnTone = 'you';
    turnText = 'ตาคุณ — จั่วการ์ดเพื่อฝัง';
  } else if (gs.phase !== 'turn') {
    turnText = `${gs.currentPlayerName} กำลังตัดสินใจ`;
  }

  const hasNowCard = gs.myHand.some((card) => isNowCardType(card.type));
  let hint: string;
  if (over) hint = 'เกมจบแล้ว';
  else if (isBlind && isMyTurn) hint = 'Curse — มองไม่เห็นมือ เล่นได้แค่สุ่มจนกว่าจะจั่วสำเร็จ';
  else if (handOrganizeMode) hint = 'ลากการ์ดบนมือเพื่อจัดเรียง';
  else if (myBuryDraw) hint = 'แตะกองจั่วเพื่อจั่วการ์ดที่จะฝัง';
  else if (ekMainTurn) {
    if (selectedPlayCards.length === 0)
      hint = 'แตะการ์ดในมือเพื่อเลือก ลากไปกองทิ้งเพื่อเล่น หรือจั่วเพื่อจบตา';
    else if (canPlaySelected)
      hint =
        selectedPlayCards.length === 1
          ? `เล่น ${CARD_LABEL[selectedPlayCards[0]!.type]}`
          : `เล่นคอมโบ ${selectedPlayCards.length} ใบ`;
    else hint = `เลือกแล้ว ${selectedPlayCards.length} ใบ — เลือกแมวให้ครบคู่ สามใบ หรือห้าแบบ`;
    if (illTakeBlocksBury && gs.myHand.some((card) => card.type === 'bury'))
      hint += " · I'll Take That ค้าง เล่น Bury ไม่ได้";
  } else if (me && !me.alive)
    hint = hasNowCard ? 'คุณระเบิดแล้ว — ยังเล่นการ์ด NOW ได้' : 'คุณระเบิดแล้ว — ดูเกมต่อได้';
  else if (canPlayNowInterrupt) hint = `เล่น ${CARD_LABEL[selectedPlayCards[0]!.type]} แทรกได้เลย`;
  else if (gs.phase === 'turn')
    hint = hasNowCard
      ? `รอ ${gs.currentPlayerName} — การ์ด NOW เล่นแทรกได้`
      : `รอ ${gs.currentPlayerName}`;
  else hint = gs.lastEvent ?? `รอ ${gs.currentPlayerName}`;

  const showPlayButton =
    (isMyTurn && handSelectActive && !handOrganizeMode && !isBlind) ||
    (canPlayNowInterrupt && !handOrganizeMode);
  const showOrganize = canReorderHand && !(handSelectActive && isMyTurn) && !over;
  const showBlindPlay = isMyTurn && isBlind && gs.phase === 'turn' && orderedHand.length > 0;

  // Whose turn comes after this one, following the direction of play.
  const nextPlayer = (() => {
    const count = gs.players.length;
    const start = gs.players.findIndex((player) => player.id === gs.currentPlayerId);
    if (start < 0) return null;
    for (let step = 1; step < count; step += 1) {
      const candidate = gs.players[(start + gs.playDirection * step + count * step) % count];
      if (candidate?.alive) return candidate;
    }
    return null;
  })();

  const seats = buildEkSeats(gs, myId);
  const handReserve = showHandDock
    ? handDockPeek
      ? PLAYER_HAND_DOCK_PEEK_RESERVE_PX
      : PLAYER_HAND_DOCK_RESERVE_PX
    : 0;
  const underCards = gs.discardHistory.slice(1, 3).reverse();

  return (
    <>
      <GameTable
        className={cn('ek-page', isHandDragging && 'ek-page--dragging')}
        topBar={
          <GameTopBar
            title="Exploding Kittens"
            meta={
              <span className="ek-meta">
                <span>{modeLabel}</span>
                <span className="ek-meta__deck">
                  <Layers size={14} aria-hidden />
                  กองจั่ว {gs.drawPileCount} ใบ
                </span>
              </span>
            }
            turn={<TurnBanner tone={turnTone}>{turnText}</TurnBanner>}
            onLeave={onLeave}
            onRestart={onRestart}
          />
        }
        seats={
          <EkSeats
            seats={seats}
            myId={myId}
            log={<EventFeed events={log} emptyText="ยังไม่มีอะไรเกิดขึ้น" />}
          />
        }
        actions={
          <ActionBar steady hint={hint}>
            {gs.seenTopCards && gs.seenTopCards.length > 0 && !seeFutureModalOpen ? (
              <Button variant="secondary" onClick={() => setSeeFutureModalOpen(true)}>
                ดูการ์ดบนกอง ({gs.seenTopCards.length})
              </Button>
            ) : null}
            {gs.shareFuturePeek && gs.shareFuturePeek.top3.length > 0 && !shareFutureModalOpen ? (
              <Button variant="secondary" onClick={() => setShareFutureModalOpen(true)}>
                ดู Share the Future
              </Button>
            ) : null}
            {showOrganize ? (
              <Button variant="secondary" onClick={() => setHandOrganizeMode((value) => !value)}>
                {handOrganizeMode ? 'เสร็จจัดเรียง' : 'จัดเรียงมือ'}
              </Button>
            ) : null}
            {showBlindPlay ? (
              <Button
                variant="secondary"
                onClick={() => {
                  const any = orderedHand[0];
                  if (any) sendAction({ type: 'play_card', cardId: any.id });
                }}
              >
                เล่นสุ่ม
              </Button>
            ) : null}
            {showPlayButton ? (
              <Button
                variant={canPlaySelected ? 'primary' : 'secondary'}
                disabled={!canPlaySelected}
                onClick={confirmPlaySelected}
              >
                {canPlayNowInterrupt ? 'เล่น NOW' : 'เล่นการ์ด'}
                {!canPlayNowInterrupt && selectedPlayIds.length > 1
                  ? ` (${selectedPlayIds.length})`
                  : ''}
              </Button>
            ) : null}
            {(ekMainTurn || myBuryDraw) && !over ? (
              <Button
                variant={canPlaySelected ? 'secondary' : 'primary'}
                disabled={!canDrawCard}
                onClick={() => {
                  setDrawFromRect(null);
                  startDraw();
                }}
              >
                จั่วการ์ด
              </Button>
            ) : null}
          </ActionBar>
        }
        dock={
          showHandDock ? (
            <div
              className="ek-hand-space"
              style={{ height: handReserve }}
              aria-hidden
              {...flyAnchor(EK_ANCHOR.hand)}
            />
          ) : null
        }
      >
        <DndContext
          sensors={tablePlaySensors}
          collisionDetection={withHandSorting(pointerWithin)}
          autoScroll={{ threshold: { x: 0.12, y: 0.18 } }}
          onDragStart={onTableDragStart}
          onDragCancel={() => setHandDragCardId(null)}
          onDragEnd={onTableDragEnd}
        >
          <div className="ek-stage">
            <div className="ek-felt" data-reverse={gs.playDirection === -1 || undefined}>
              <section className="ek-pile ek-pile--draw" aria-label="กองจั่ว">
                <div className="ek-pile__slot" data-ready={canDrawCard || undefined}>
                  <DrawToHand
                    label="จั่วการ์ด"
                    src={
                      gs.drawPileTopFaceUp === 'imploding_kitten'
                        ? CARD_IMAGE.imploding_kitten
                        : CARD_BACK_URL
                    }
                    onDraw={
                      canDrawCard
                        ? (origin) => {
                            setDrawFromRect(origin);
                            startDraw();
                          }
                        : undefined
                    }
                  >
                    <div className="ek-pile__card" {...flyAnchor(EK_ANCHOR.deck)}>
                      {gs.drawPileCount === 0 ? (
                        <div className="ek-pile__empty">หมดกอง</div>
                      ) : gs.drawPileTopFaceUp === 'imploding_kitten' ? (
                        <div
                          ref={drawPileRef}
                          className="ek-draw-face-up"
                          title="Imploding Kitten หงายหน้า"
                        >
                          <img
                            src={CARD_IMAGE.imploding_kitten}
                            alt={CARD_LABEL.imploding_kitten}
                            className="ek-draw-face-up__img"
                          />
                          <span className="ek-draw-face-up__badge">หงายหน้า</span>
                        </div>
                      ) : (
                        <DeckStack
                          ref={drawPileRef}
                          backSrc={CARD_BACK_URL}
                          className="ek-deck-stack"
                          motionClassName="ek-deck-stack-motion"
                          layerClassName="ek-deck-layer"
                          shuffleTick={deckShuffleTick}
                        />
                      )}
                    </div>
                  </DrawToHand>
                </div>
                <p className="ek-pile__label">
                  กองจั่ว <strong>{gs.drawPileCount}</strong>
                </p>
              </section>

              <div className="ek-flow" aria-live="polite">
                <span className="ek-flow__arrow" aria-hidden>
                  {gs.playDirection === -1 ? <Undo2 size={18} /> : <Redo2 size={18} />}
                </span>
                {over ? null : gs.pendingTurnsForCurrent > 1 ? (
                  <p>
                    <strong>{gs.currentPlayerName}</strong> เล่นอีก {gs.pendingTurnsForCurrent} ตา
                  </p>
                ) : nextPlayer ? (
                  <p>
                    ถัดไป <strong>{nextPlayer.id === myId ? 'คุณ' : nextPlayer.name}</strong>
                  </p>
                ) : null}
                {gs.playDirection === -1 ? <p className="ek-flow__note">เล่นย้อนทิศ</p> : null}
              </div>

              <EkDiscardPlayDropzone
                disabled={handDragMode !== 'play'}
                active={discardPlayZoneActive}
              >
                <button
                  type="button"
                  className="ek-pile__slot ek-pile__slot--discard"
                  disabled={gs.discardHistory.length === 0}
                  onClick={() => setShowDiscardModal(true)}
                  aria-label={`กองทิ้ง ${gs.discardCount} ใบ — แตะเพื่อดูทั้งหมด`}
                >
                  <span className="ek-pile__card">
                    {underCards.map((type, index) => (
                      <img
                        key={`${gs.discardCount}-${index}`}
                        className="ek-discard__under"
                        data-slot={underCards.length - index}
                        src={CARD_IMAGE[type]}
                        alt=""
                        draggable={false}
                      />
                    ))}
                    {gs.discardTop ? (
                      <img
                        key={gs.discardCount}
                        className="ek-discard__top"
                        src={CARD_IMAGE[gs.discardTop]}
                        alt={CARD_LABEL[gs.discardTop]}
                        draggable={false}
                        {...flyAnchor(EK_ANCHOR.discard)}
                      />
                    ) : (
                      <span className="ek-pile__empty" {...flyAnchor(EK_ANCHOR.discard)}>
                        ยังว่าง
                      </span>
                    )}
                  </span>
                </button>
                <p className="ek-pile__label">
                  กองทิ้ง <strong>{gs.discardCount}</strong>
                </p>
              </EkDiscardPlayDropzone>
            </div>
            {gs.lastEvent && !over ? (
              <p key={log[0]?.id} className="ek-last">
                {gs.lastEvent}
              </p>
            ) : null}
          </div>

          {showHandDock ? (
            <PlayerHand
              cards={orderedHand}
              getCardId={(c) => c.id}
              dragMode={handDragMode}
              dockPeek={handDockPeek}
              draggableIdPrefix="hand"
              selectedIds={handSelectActive && !handOrganizeMode ? selectedPlayIds : []}
              onSelectToggle={handSelectActive && !handOrganizeMode ? toggleHandSelect : undefined}
              disabledCardIds={disabledHandCardIds}
              onReorder={onHandReorder}
              drawAnimation={{ newlyDrawnIds, drawFromRect, drawFromRef: drawPileRef }}
              getPreview={(card) => ({
                src: isBlind ? CARD_BACK_URL : CARD_IMAGE[card.type],
                alt: isBlind ? 'การ์ดคว่ำ' : CARD_LABEL[card.type],
                caption: isBlind
                  ? '???'
                  : gs.myMarkedCardId === card.id
                    ? `${CARD_LABEL[card.type]} · Marked`
                    : CARD_LABEL[card.type],
              })}
              renderCard={({ card }) => {
                const marked = !isBlind && gs.myMarkedCardId === card.id;
                return (
                  <span className={marked ? 'ek-hand-marked' : undefined}>
                    <img
                      src={isBlind ? CARD_BACK_URL : CARD_IMAGE[card.type]}
                      alt=""
                      className="ek-player-hand-card-img"
                      loading="lazy"
                    />
                    {marked ? <span className="ek-hand-marked__chip">Mark</span> : null}
                  </span>
                );
              }}
              aria-label={`มือของคุณ (${orderedHand.length} ใบ)`}
              className="ek-player-hand-dock"
            />
          ) : null}

          <DragOverlay dropAnimation={null}>
            {handDragCard ? (
              <img
                src={isBlind ? CARD_BACK_URL : CARD_IMAGE[handDragCard.type]}
                alt=""
                className="player-hand-drag-overlay"
              />
            ) : null}
          </DragOverlay>
        </DndContext>
      </GameTable>

      {/* The game's own modals are styled under the night-page scope, like the table. */}
      <div className="app-night-page ek-overlays">
        <EkNoticeModals
          gs={gs}
          showStealPopup={showStealPopup}
          showThreeClaimPopup={showThreeClaimPopup}
          showFiveCatsDiscardPickPopup={showFiveCatsDiscardPickPopup}
          onDismissSteal={() => setShowStealPopup(false)}
          onDismissThreeClaim={() => setShowThreeClaimPopup(false)}
          onDismissFiveCats={() => setShowFiveCatsDiscardPickPopup(false)}
        />

        {gs.phase === 'explosion_reveal' && gs.explosionReveal && (
          <EkExplosionReveal reveal={gs.explosionReveal} />
        )}

        <EkGameOverModal
          gs={gs}
          myId={myId}
          gameOverRanking={gameOverRanking}
          onLeave={onLeave}
          onRestart={onRestart}
        />

        {gs.seenTopCards && gs.seenTopCards.length > 0 && seeFutureModalOpen && (
          <EkTopThreeModal
            mode="see-the-future"
            cards={gs.seenTopCards}
            cardVisuals={{ label: CARD_LABEL, image: CARD_IMAGE }}
            onAck={() => setSeeFutureModalOpen(false)}
            actor={{
              id: myId,
              name: gs.players.find((p) => p.id === myId)?.name ?? 'คุณ',
              role: 'ผู้ดูกอง',
            }}
          />
        )}

        {gs.shareFuturePeek && gs.shareFuturePeek.top3.length > 0 && shareFutureModalOpen && (
          <EkTopThreeModal
            mode="share-the-future"
            cards={gs.shareFuturePeek.top3}
            cardVisuals={{ label: CARD_LABEL, image: CARD_IMAGE }}
            onAck={() => {
              sendAction({ type: 'acknowledge_share_future_peek' });
              setShareFutureModalOpen(false);
            }}
            actor={{
              id: myId,
              name: gs.players.find((p) => p.id === myId)?.name ?? 'คุณ',
              role: 'ผู้รับ Share',
            }}
          />
        )}

        {gs.phase === 'reaction' && pa && (
          <EkReactionModal
            gs={gs}
            myId={myId}
            pa={pa}
            reactionOneLiner={reactionOneLiner}
            aliveCount={aliveCount}
            canReactNope={canReactNope}
            hasPassedReaction={hasPassedReaction}
            needsReactionAutoPass={Boolean(needsReactionAutoPass)}
            reactionCountdownFrac={reactionCountdownFrac}
            reactionRemainingMs={reactionRemainingMs}
            hasNope={hasNope}
            me={me}
            blockedNopeSelfAction={blockedNopeSelfAction}
            blockedNopeOwnChain={blockedNopeOwnChain}
            onNope={reactNope}
            onPass={() => sendAction({ type: 'react_pass' })}
          />
        )}

        {gs.phase === 'barking_kitten_show' && barkingShow && (
          <EkBarkingShowModal
            barkingShow={barkingShow}
            aliveCount={aliveCount}
            hasAcked={hasAckedBarkingShow}
            onAck={() => sendAction({ type: 'acknowledge_barking_kitten_show' })}
          />
        )}

        <EkTargetPickModals
          gs={gs}
          myId={myId}
          sendAction={sendAction}
          playTargetModal={playTargetModal}
          stealPairTargets={stealPairTargets}
          aliveOpponents={aliveOpponents}
          illTakeTargetOptions={illTakeTargetOptions}
          favorTargetOptions={favorTargetOptions}
          onConfirmPair={confirmPairTarget}
          onConfirmBarkingPair={confirmBarkingPairTarget}
          onConfirmBarkingLoner={confirmBarkingLonerPairTarget}
          onConfirmThreeClaim={confirmThreeClaim}
          onSetPlayTargetModal={setPlayTargetModal}
        />

        <EkFavorGiveModal gs={gs} myId={myId} sendAction={sendAction} />

        <EkPhasePromptModals
          gs={gs}
          myId={myId}
          sendAction={sendAction}
          alterOrder={alterOrder}
          alterFutureDndSensors={alterFutureDndSensors}
          onAlterFutureDragEnd={onAlterFutureDragEnd}
        />
      </div>

      <GameDialog
        open={showDiscardModal}
        onClose={() => setShowDiscardModal(false)}
        title="กองทิ้งทั้งหมด"
        description="เรียงจากใหม่ไปเก่า"
        size="lg"
        actions={<Button onClick={() => setShowDiscardModal(false)}>ปิด</Button>}
      >
        <ol className="ek-discard-list">
          {gs.discardHistory.map((type, index) => (
            <li key={`discard-${gs.discardHistory.length - index}`}>
              <img src={CARD_IMAGE[type]} alt="" loading="lazy" draggable={false} />
              <span>
                {index + 1}. {CARD_LABEL[type]}
              </span>
            </li>
          ))}
        </ol>
      </GameDialog>

      {gs.drawReveal && drawRevealAnim !== 'off' && (
        <div
          className={`ek-draw-reveal-peek${drawRevealAnim === 'shown' ? ' ek-draw-reveal-peek--shown' : ''}${drawRevealAnim === 'leave' ? ' ek-draw-reveal-peek--leave' : ''}`}
          role="status"
          aria-live="polite"
          aria-label={`จั่วได้ ${CARD_LABEL[gs.drawReveal.type]}`}
        >
          <img
            src={CARD_IMAGE[gs.drawReveal.type]}
            alt=""
            className="ek-draw-reveal-peek__img"
            loading="eager"
            aria-hidden
          />
          <div className="ek-draw-reveal-peek__label">{CARD_LABEL[gs.drawReveal.type]}</div>
        </div>
      )}
    </>
  );
}
