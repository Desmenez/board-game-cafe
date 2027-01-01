import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CircleHelp } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  DndContext,
  DragOverlay,
  pointerWithin,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import {
  spicyDeclareLabelTh,
  spicyPhaseLabelTh,
  spicySpecialLabelTh,
  type SpicyAction,
  type SpicyCard,
  type SpicyDeclaration,
  type SpicyPlayerView,
} from 'shared';
import {
  ActionBar,
  GameTable,
  GameTopBar,
  TurnBanner,
  type TurnBannerTone,
} from '../../components/game-kit';
import { GameSoundButton } from '../../components/game-motion/GameSoundButton';
import { GameOverModal } from '../../components/game-shell';
import { DeckStack } from '../../components/deck-stack';
import { PlayerAvatar } from '../../components/player-avatar';
import { useSpicyMotion } from './useSpicyMotion';
import {
  DrawToHand,
  useNewlyDrawnCardIds,
  useHandOrder,
  withHandSorting,
  PlayerHand,
  PLAYER_HAND_DOCK_PEEK_RESERVE_PX,
  useLockBodyScroll,
  usePlayDragSensors,
} from '../../components/player-hand';
import { Button } from '../../components/ui';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import { cn } from '../../utils/cn';
import {
  spicyCardBackUrl,
  spicyCardFaceUrl,
  spicyCardLabelTh,
  spicyDeclaredFaceUrl,
  spicySpecialUrl,
  spicyTrophyUrl,
  spicyWorldsEndUrl,
} from './art';
import { SpicyChallengeRevealModal } from './components/SpicyChallengeRevealModal';
import { SpicyDeclareModal } from './components/SpicyDeclareModal';
import { SPICY_PLAY_DROP_ID, SpicyPlayDropzone } from './components/SpicyPlayDropzone';
import { SpicyGameOverBody } from './components/SpicyGameOverBody';
import { SpicyPassToast, SpicyRoundSummaryToast } from './components/SpicyRoundSummaryToast';
import { SpicySeats } from './components/SpicySeats';
import { SpicyTuckModal } from './components/SpicyTuckModal';
import './spicy.css';

type Props = {
  gameState: SpicyPlayerView;
  myId: string;
  sendAction: (action: unknown) => void;
  onLeave: () => void;
  onRestart?: () => void;
};

function send(sendAction: Props['sendAction'], action: SpicyAction) {
  sendAction(action);
}

const HAND_PREFIX = 'hand';

export function SpicyGame({ gameState, myId, sendAction, onLeave, onRestart }: Props) {
  const handOrder = useHandOrder();
  const view = gameState;
  const you = view.you;
  const [dragCardId, setDragCardId] = useState<string | null>(null);
  const [pendingPlayId, setPendingPlayId] = useState<string | null>(null);
  const playSensors = usePlayDragSensors();

  useYourTurnToast(
    you.canAct &&
      view.phase !== 'game_over' &&
      view.phase !== 'challenge_reveal' &&
      view.phase !== 'round_summary',
  );

  const hand = you.hand;
  const [drawFromRect, setDrawFromRect] = useState<DOMRect | null>(null);
  const deckRef = useRef<HTMLDivElement>(null);
  const newlyDrawnIds = useNewlyDrawnCardIds(useMemo(() => hand.map((c) => c.id), [hand]));
  const canDragPlay = you.canPlay || you.canCopyCat;
  const pendingCard = pendingPlayId ? (hand.find((c) => c.id === pendingPlayId) ?? null) : null;
  const dragCard = dragCardId ? (hand.find((c) => c.id === dragCardId) ?? null) : null;
  const isDragging = dragCardId !== null;
  useLockBodyScroll(isDragging);

  useEffect(() => {
    setPendingPlayId(null);
    setDragCardId(null);
  }, [view.phase, view.activePlayerId, you.canPlay, you.canCopyCat]);

  const winners = new Set(view.result?.winners ?? []);
  const iWon = winners.has(myId);
  const showHand =
    hand.length > 0 &&
    view.phase !== 'game_over' &&
    view.phase !== 'challenge_reveal' &&
    view.phase !== 'round_summary';

  const activeName = view.seats.find((s) => s.id === view.activePlayerId)?.name;
  const meName = view.seats.find((s) => s.id === myId)?.name ?? 'คุณ';
  const topOwner = view.topOwnerId ? view.seats.find((s) => s.id === view.topOwnerId) : null;
  const rail = useSpicyMotion(view, myId);
  const roundToastKey = view.roundSummary
    ? `${view.roundSummary.reason}:${view.roundSummary.rows.map((r) => `${r.playerId}:${r.points}`).join(',')}`
    : '';
  const lastRoundToastKey = useRef('');
  const lastPassNoticeSeq = useRef<number | null>(null);

  useEffect(() => {
    if (view.phase !== 'round_summary' || !view.roundSummary || !roundToastKey) return;
    if (lastRoundToastKey.current === roundToastKey) return;
    lastRoundToastKey.current = roundToastKey;
    const summary = view.roundSummary;
    toast.custom(
      (toastState) => (
        <SpicyRoundSummaryToast
          summary={summary}
          seats={view.seats}
          myId={myId}
          visible={toastState.visible}
        />
      ),
      {
        id: `spicy-round-${roundToastKey}`,
        duration: 2800,
        position: 'top-left',
      },
    );
    send(sendAction, { type: 'ack_round' });
  }, [myId, roundToastKey, sendAction, view.phase, view.roundSummary, view.seats]);

  useEffect(() => {
    const notice = view.passNotice;
    if (lastPassNoticeSeq.current === null) {
      lastPassNoticeSeq.current = view.passNoticeSeq;
      return;
    }
    if (!notice || view.passNoticeSeq <= lastPassNoticeSeq.current) return;
    lastPassNoticeSeq.current = view.passNoticeSeq;
    toast.custom(
      (toastState) => (
        <SpicyPassToast
          playerId={notice.playerId}
          playerName={notice.playerName}
          myId={myId}
          visible={toastState.visible}
        />
      ),
      {
        id: `spicy-pass-${view.passNoticeSeq}`,
        duration: 2200,
        position: 'top-left',
      },
    );
  }, [myId, view.passNotice, view.passNoticeSeq]);

  const openPlayForCard = useCallback(
    (cardId: string) => {
      if (!canDragPlay || rail.busy) return;
      if (!hand.some((c) => c.id === cardId)) return;
      setPendingPlayId(cardId);
    },
    [canDragPlay, hand, rail.busy],
  );

  const onDragStart = useCallback(
    (event: DragStartEvent) => {
      if (!canDragPlay) return;
      const id = event.active.id.toString();
      if (!id.startsWith(`${HAND_PREFIX}-`)) return;
      const cardId = id.slice(HAND_PREFIX.length + 1);
      if (!hand.some((c) => c.id === cardId)) return;
      setDragCardId(cardId);
    },
    [canDragPlay, hand],
  );

  const onDragEnd = useCallback(
    (event: DragEndEvent) => {
      const cardId = dragCardId;
      setDragCardId(null);
      if (!cardId || !canDragPlay) return;
      const overId = event.over?.id?.toString();
      if (overId === SPICY_PLAY_DROP_ID) openPlayForCard(cardId);
    },
    [dragCardId, canDragPlay, openPlayForCard],
  );

  const onDragCancel = useCallback(() => setDragCardId(null), []);

  const confirmDeclare = (declaration: SpicyDeclaration) => {
    if (!pendingPlayId) return;
    // Prefer normal play when it's your turn; Copy Cat is for others in the window.
    if (you.canPlay) {
      send(sendAction, {
        type: 'play_card',
        cardId: pendingPlayId,
        number: declaration.number,
        spice: declaration.spice,
      });
    } else if (you.canCopyCat) {
      send(sendAction, { type: 'copy_cat', cardId: pendingPlayId });
    }
    setPendingPlayId(null);
  };

  const live = view.phase !== 'game_over';
  const meActive = view.activePlayerId === myId;
  const canChallengeAny = you.canChallenge || you.canChallengeCopy;
  const claim = view.topDeclaration ? spicyDeclareLabelTh(view.topDeclaration) : null;

  let turnTone: TurnBannerTone;
  let turnText: string;
  if (!live) {
    turnTone = 'waiting';
    turnText = 'เกมจบแล้ว';
  } else if (view.phase === 'turn') {
    turnTone = meActive ? 'you' : 'other';
    turnText = meActive ? 'ตาคุณ' : `ตา ${activeName ?? '…'}`;
  } else {
    turnTone = you.canAct ? 'you' : 'waiting';
    turnText = spicyPhaseLabelTh(view.phase);
  }

  let hint: string;
  if (!live) {
    hint = view.result?.reason ?? 'เกมจบแล้ว';
  } else if (you.canPlay) {
    hint = 'ลากจากมือมาวาง · หรือแตะการ์ด';
  } else if (canChallengeAny && claim) {
    hint = `ท้าทาย ${claim}`;
  } else if (you.canCopyCat) {
    hint = 'ลากจากมือมาวาง · หรือแตะการ์ด';
  } else {
    hint = `${spicyPhaseLabelTh(view.phase)} · ตา ${activeName ?? '…'}`;
  }

  /** Buttons stay put while a card is in the air, but do nothing until it lands. */
  const act = (action: SpicyAction) => {
    if (rail.busy) return;
    send(sendAction, action);
  };

  const handProps = {
    ...handOrder,
    cards: hand,
    drawAnimation: { newlyDrawnIds, drawFromRect, drawFromRef: deckRef, flightMs: 860 },
    getCardId: (c: SpicyCard) => c.id,
    dockPeek: true,
    className: 'spicy-player-hand-dock',
    getPreview: (card: SpicyCard) => ({
      src: spicyCardFaceUrl(card),
      alt: spicyCardLabelTh(card),
      caption: spicyCardLabelTh(card),
    }),
    renderCard: ({ card }: { card: SpicyCard }) => (
      <img
        src={spicyCardFaceUrl(card)}
        alt={spicyCardLabelTh(card)}
        className="spicy-hand-card-img"
        loading="lazy"
      />
    ),
    'aria-label': `มือของคุณ (${hand.length} ใบ)`,
  };

  return (
    <DndContext
      sensors={playSensors}
      collisionDetection={withHandSorting(pointerWithin)}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragCancel={onDragCancel}
    >
      <GameTable
        className={cn('spicy-page', isDragging && 'spicy-page--dragging')}
        topBar={
          <GameTopBar
            title="Spicy"
            meta={view.lastEvent}
            turn={<TurnBanner tone={turnTone}>{turnText}</TurnBanner>}
            actions={
              <span className="spicy-sound">
                <GameSoundButton sound={rail.sound} mute={rail.mute} />
              </span>
            }
            onLeave={onLeave}
            onRestart={onRestart}
          />
        }
        seats={<SpicySeats view={view} myId={myId} />}
        actions={
          <ActionBar
            className="spicy-actions"
            steady
            hint={hint}
            ariaLabel={canChallengeAny ? 'ข้ามหรือท้าทายใบบนสุด' : 'การกระทำในตานี้'}
          >
            {you.canPass || canChallengeAny || you.canDecline ? (
              <>
                {you.canPass ? (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      if (rail.busy) return;
                      setDrawFromRect(null);
                      send(sendAction, { type: 'pass' });
                    }}
                  >
                    ข้าม · จั่ว 1
                  </Button>
                ) : null}
                {you.canDecline ? (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => act({ type: 'decline_challenge' })}
                  >
                    ไม่ท้า (ถ้วย)
                  </Button>
                ) : null}
                {you.canChallenge ? (
                  <>
                    <Button
                      type="button"
                      variant="danger"
                      onClick={() => act({ type: 'challenge', trait: 'number' })}
                    >
                      เลขผิด!
                    </Button>
                    <Button
                      type="button"
                      variant="danger"
                      onClick={() => act({ type: 'challenge', trait: 'spice' })}
                    >
                      เครื่องเทศผิด!
                    </Button>
                  </>
                ) : null}
                {you.canChallengeCopy ? (
                  <Button
                    type="button"
                    variant="danger"
                    onClick={() => act({ type: 'challenge_copy' })}
                  >
                    Wrong!
                  </Button>
                ) : null}
              </>
            ) : null}
          </ActionBar>
        }
        dock={
          // Kept through the reveal and round summary, so the table does not resize behind them.
          live && hand.length > 0 ? (
            <div
              className="spicy-hand-space"
              style={{ height: PLAYER_HAND_DOCK_PEEK_RESERVE_PX }}
            />
          ) : undefined
        }
      >
        <section ref={rail.ref} className="spicy-stage" aria-label="โต๊ะเกม" inert={rail.busy}>
          <div className="spicy-piles">
            <div className="spicy-pile">
              <h2 className="spicy-pile__title">กองจั่ว</h2>
              <DrawToHand
                className="spicy-card-slot"
                label="ข้ามและจั่ว 1 ใบ"
                src={spicyCardBackUrl()}
                onDraw={
                  you.canPass && view.drawCount > 0
                    ? (origin) => {
                        setDrawFromRect(origin);
                        send(sendAction, { type: 'pass' });
                      }
                    : undefined
                }
              >
                {view.drawCount > 0 ? (
                  <DeckStack
                    ref={deckRef}
                    backSrc={spicyCardBackUrl()}
                    layers={Math.min(5, Math.max(1, Math.ceil(view.drawCount / 16)))}
                    className="spicy-deck-stack"
                    layerClassName="spicy-deck-layer"
                    offset={4}
                  />
                ) : (
                  <div className="spicy-card-empty">ว่าง</div>
                )}
              </DrawToHand>
              <p className="spicy-pile__count">{view.drawCount} ใบ</p>
              <p className="spicy-pile__note">
                {view.cardsUntilWorldsEnd == null
                  ? null
                  : view.cardsUntilWorldsEnd <= 0
                    ? 'จั่วครั้งถัดไปจะจบเกม'
                    : `จะจบเกมในอีก ${view.cardsUntilWorldsEnd} ใบจั่ว`}
              </p>
            </div>

            <div
              className="spicy-pile spicy-pile--spicy"
              data-playable={canDragPlay || undefined}
              data-dragging={(isDragging && canDragPlay) || undefined}
            >
              <h2 className="spicy-pile__title">กองเผ็ด</h2>
              <SpicyPlayDropzone disabled={!canDragPlay} active={canDragPlay}>
                <div
                  className={cn(
                    'spicy-card-slot',
                    view.spiceRaiderIndex != null && 'spicy-card-slot--raider',
                  )}
                >
                  {view.spicyStackCount > 0 ? (
                    <>
                      <DeckStack
                        backSrc={spicyCardBackUrl()}
                        layers={Math.min(5, Math.max(1, view.spicyStackCount))}
                        className="spicy-deck-stack"
                        layerClassName="spicy-deck-layer"
                        offset={4}
                      />
                      {view.topDeclaration ? (
                        <div
                          className="spicy-deck-claim"
                          role="img"
                          aria-live="polite"
                          aria-label={`ประกาศบนสุด ${spicyDeclareLabelTh(view.topDeclaration)}${
                            topOwner ? ` โดย ${topOwner.name}` : ''
                          }`}
                        >
                          <img
                            src={spicyDeclaredFaceUrl(view.topDeclaration)}
                            alt=""
                            className="spicy-deck-claim__face"
                          />
                          <span className="spicy-deck-claim__veil" aria-hidden>
                            <CircleHelp strokeWidth={2.25} />
                          </span>
                          {topOwner ? (
                            <PlayerAvatar
                              playerId={topOwner.id}
                              name={topOwner.name}
                              size={24}
                              decorative
                              className="spicy-deck-claim__who"
                            />
                          ) : null}
                        </div>
                      ) : null}
                    </>
                  ) : (
                    <div className="spicy-card-empty">
                      {canDragPlay ? 'ลากการ์ดมาวาง' : 'กองว่าง'}
                    </div>
                  )}
                </div>
              </SpicyPlayDropzone>
              <p className="spicy-pile__count">
                {view.spicyStackCount} ใบ
                {view.spiceRaiderIndex != null ? (
                  <span className="spicy-pile__raider">Paw</span>
                ) : null}
              </p>
              <p className="spicy-pile__note" aria-hidden>
                {claim ? (
                  <>
                    <strong>{claim}</strong>
                    {topOwner ? ` · ${topOwner.name}` : ''}
                  </>
                ) : null}
              </p>
            </div>
          </div>

          <ul className="spicy-extras">
            {view.specialCard ? (
              <li className="spicy-extra">
                <img src={spicySpecialUrl(view.specialCard)} alt="" className="spicy-extra__card" />
                <span className="spicy-extra__label">{spicySpecialLabelTh(view.specialCard)}</span>
              </li>
            ) : null}
            {view.cardsUntilWorldsEnd != null ? (
              <li className="spicy-extra">
                <img src={spicyWorldsEndUrl()} alt="" className="spicy-extra__card" />
                <span className="spicy-extra__label">World’s End</span>
              </li>
            ) : null}
            {view.trophiesLeft > 0 ? (
              <li className="spicy-extra">
                <span
                  className="spicy-extra__trophies"
                  role="img"
                  aria-label={`ถ้วยรางวัลเหลือ ${view.trophiesLeft} ใบ`}
                >
                  {Array.from({ length: view.trophiesLeft }, (_, i) => (
                    <img
                      key={`trophy-${i}`}
                      src={spicyTrophyUrl()}
                      alt=""
                      className="spicy-extra__card"
                    />
                  ))}
                </span>
                <span className="spicy-extra__label" aria-hidden>
                  ถ้วย × {view.trophiesLeft}
                </span>
              </li>
            ) : null}
          </ul>
        </section>
      </GameTable>

      {showHand ? (
        canDragPlay ? (
          <PlayerHand
            {...handProps}
            dragMode="play"
            draggableIdPrefix={HAND_PREFIX}
            selectedIds={pendingPlayId ? [pendingPlayId] : []}
            onSelectToggle={openPlayForCard}
          />
        ) : (
          <PlayerHand {...handProps} dragMode="none" selectedIds={[]} />
        )
      ) : null}

      <DragOverlay dropAnimation={null}>
        {dragCard ? (
          <img
            src={spicyCardFaceUrl(dragCard)}
            alt={spicyCardLabelTh(dragCard)}
            className="spicy-drag-overlay"
          />
        ) : null}
      </DragOverlay>

      {pendingCard && (you.canPlay || you.canCopyCat) ? (
        <SpicyDeclareModal
          open
          card={pendingCard}
          mode={you.canPlay ? 'play' : 'copy'}
          legalDeclarations={you.legalDeclarations}
          copyDeclaration={view.lastPlay?.declaration ?? null}
          actorId={myId}
          actorName={meName}
          onConfirm={confirmDeclare}
          onCancel={() => setPendingPlayId(null)}
        />
      ) : null}

      {you.canTuck ? (
        <SpicyTuckModal
          open
          hand={hand}
          onConfirm={(cardIds) => send(sendAction, { type: 'tuck_cards', cardIds })}
        />
      ) : null}

      {!rail.busy && view.phase === 'challenge_reveal' && view.challengeReveal ? (
        <SpicyChallengeRevealModal
          reveal={view.challengeReveal}
          seats={view.seats}
          myId={myId}
          canAck={you.canAckChallenge}
          onAck={() => send(sendAction, { type: 'ack_challenge' })}
        />
      ) : null}

      {view.phase === 'game_over' ? (
        <GameOverModal
          titleId="spicy-game-over-title"
          onLeave={onLeave}
          onRestart={onRestart}
          tone={iWon ? 'win' : 'default'}
          panelClassName="spicy-game-over-modal"
        >
          <SpicyGameOverBody
            titleId="spicy-game-over-title"
            iWon={iWon}
            reason={view.result?.reason}
            scores={view.scores ?? []}
            winners={winners}
            myId={myId}
          />
        </GameOverModal>
      ) : null}
    </DndContext>
  );
}
