import {
  DndContext,
  DragOverlay,
  pointerWithin,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  canPlayOnExpedition,
  type LostCitiesAction,
  type LostCitiesCard,
  type LostCitiesPlayerView,
} from 'shared';
import {
  ActionBar,
  GameTable,
  GameTopBar,
  SeatList,
  TurnBanner,
  type TurnBannerTone,
  TurnSteps,
} from '../../components/game-kit';
import {
  PlayerHand,
  useHandOrder,
  useLockBodyScroll,
  useNewlyDrawnCardIds,
  usePlayDragSensors,
  withHandSorting,
} from '../../components/player-hand';
import { Button } from '../../components/ui';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import { cn } from '../../utils/cn';
import { LC_TITLE, LOST_CITIES_COLOUR_SHORT, lostCitiesCardAlt, lostCitiesCardImage } from './art';
import { LostCitiesCardFace } from './components/LostCitiesCardFace';
import { LostCitiesExpedition } from './components/LostCitiesExpedition';
import { LostCitiesGameOver, LostCitiesRoundEnd } from './components/LostCitiesEndings';
import { LostCitiesMiddleRow } from './components/LostCitiesMiddleRow';
import { lostCitiesDiscardDropId } from './lostCitiesDropIds';
import { LostCitiesPlayDrop } from './components/LostCitiesPlayDrop';
import './lost-cities.css';

const LC_HAND_PREFIX = 'lc-hand';

const expeditionDropId = (colour: string) => `lc-expedition-${colour}`;

type Props = {
  gameState: LostCitiesPlayerView;
  myId: string;
  sendAction: (action: unknown) => void;
  onLeave: () => void;
  onRestart?: () => void;
};

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return reduced;
}

export function LostCitiesGame({ gameState, myId, sendAction, onLeave, onRestart }: Props) {
  const view = gameState;
  const handOrder = useHandOrder();
  const playSensors = usePlayDragSensors();
  const reduceMotion = usePrefersReducedMotion();
  const animateMoves = !reduceMotion;
  const deckRef = useRef<HTMLElement | null>(null);
  const [drawFromRect, setDrawFromRect] = useState<DOMRect | null>(null);

  const isMyTurn = view.phase === 'playing' && view.currentPlayerId === myId;
  const canPlay = isMyTurn && view.turnStep === 'play' && view.canAct;
  const canDraw = isMyTurn && view.turnStep === 'draw' && view.canAct;
  const isGameOver = view.phase === 'game_over';

  useYourTurnToast(isMyTurn && !isGameOver, !isGameOver);

  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [dragCardId, setDragCardId] = useState<string | null>(null);
  const suppressClickRef = useRef(false);
  const handIds = useMemo(() => view.myHand.map((c) => c.id), [view.myHand]);
  const newlyDrawn = useNewlyDrawnCardIds(handIds);

  /* A picked card belongs to one step of the turn. */
  const stepKey = `${view.turnStep}|${view.currentPlayerId}|${view.roundNumber}|${view.phase}`;
  const [pickKey, setPickKey] = useState(stepKey);
  if (pickKey !== stepKey) {
    setPickKey(stepKey);
    setSelectedCardId(null);
  }

  const selectedCard = useMemo(
    () => (selectedCardId ? (view.myHand.find((c) => c.id === selectedCardId) ?? null) : null),
    [selectedCardId, view.myHand],
  );

  const selectedExpedition = selectedCard
    ? (view.players.find((p) => p.id === myId)?.expeditions[selectedCard.colour] ?? [])
    : [];

  const me = view.players.find((p) => p.id === myId);
  const opponent = view.players.find((p) => p.id !== myId);
  const activePlayer = view.players.find((p) => p.id === view.currentPlayerId);

  const send = (action: LostCitiesAction) => sendAction(action);

  const dragCard = useMemo(
    () => (dragCardId ? (view.myHand.find((c) => c.id === dragCardId) ?? null) : null),
    [dragCardId, view.myHand],
  );
  useLockBodyScroll(dragCardId != null);

  const onDragStart = (event: DragStartEvent) => {
    if (!canPlay) return;
    const id = String(event.active.id);
    if (!id.startsWith(`${LC_HAND_PREFIX}-`)) return;
    const cardId = id.slice(LC_HAND_PREFIX.length + 1);
    if (!view.myHand.some((c) => c.id === cardId)) return;
    suppressClickRef.current = true;
    setDragCardId(cardId);
  };

  const finishDrag = () => {
    setDragCardId(null);
    window.setTimeout(() => {
      suppressClickRef.current = false;
    }, 0);
  };

  const onDragEnd = (event: DragEndEvent) => {
    const card = dragCard;
    finishDrag();
    if (!card || !canPlay) return;
    const overId = event.over?.id?.toString();
    if (overId === lostCitiesDiscardDropId(card.colour)) {
      send({ type: 'discard', cardId: card.id });
      setSelectedCardId(null);
      return;
    }
    if (overId === expeditionDropId(card.colour)) {
      const expedition = me?.expeditions[card.colour] ?? [];
      if (!canPlayOnExpedition(expedition, card).ok) return;
      send({ type: 'play', cardId: card.id });
      setSelectedCardId(null);
    }
  };

  const onHandSelect = (cardId: string) => {
    if (!canPlay || suppressClickRef.current) return;
    setSelectedCardId((prev) => (prev === cardId ? null : cardId));
  };

  const waitingNames = view.players
    .filter((p) => !view.roundAcks.includes(p.id))
    .map((p) => p.name);

  /* ── Turn banner ── */
  let tone: TurnBannerTone = isMyTurn ? 'you' : 'other';
  let turnText: string;
  if (isGameOver) {
    tone = 'waiting';
    turnText = 'เกมจบแล้ว';
  } else if (view.phase === 'round_end') {
    tone = 'waiting';
    turnText = `จบรอบ ${view.roundNumber}`;
  } else if (isMyTurn) {
    turnText = view.turnStep === 'play' ? 'ตาของคุณ — เล่นหรือทิ้ง 1 ใบ' : 'ตาของคุณ — จั่ว 1 ใบ';
  } else {
    turnText = `ตาของ ${activePlayer?.name ?? '…'}`;
  }

  /* ── Action bar ── */
  const playCheck =
    canPlay && selectedCard ? canPlayOnExpedition(selectedExpedition, selectedCard) : null;
  let hint: ReactNode = view.lastEvent || null;
  let buttons: ReactNode = null;
  if (view.phase === 'playing' && !canDraw) {
    /* The play buttons hold their place through the opponent's turn. */
    if (!canPlay) {
      hint = view.lastEvent || null;
    } else if (selectedCard && playCheck) {
      const colourName = LOST_CITIES_COLOUR_SHORT[selectedCard.colour] ?? selectedCard.colour;
      hint = playCheck.ok
        ? `${lostCitiesCardAlt(selectedCard)} — วางลงเส้นทาง${colourName} หรือทิ้งลงกองกลางสีเดียวกัน`
        : `${lostCitiesCardAlt(selectedCard)} — เล่นไม่ได้: ${playCheck.reason}`;
    } else {
      hint = 'แตะการ์ดเพื่อเลือก หรือลากไปวางบนโต๊ะ';
    }
    buttons = (
      <>
        <Button
          type="button"
          variant="secondary"
          size="lg"
          disabled={!canPlay || !selectedCard}
          onClick={() => {
            if (!selectedCard) return;
            send({ type: 'discard', cardId: selectedCard.id });
            setSelectedCardId(null);
          }}
        >
          ทิ้ง
        </Button>
        <Button
          type="button"
          size="lg"
          disabled={!canPlay || !selectedCard || !playCheck?.ok}
          onClick={() => {
            if (!selectedCard) return;
            send({ type: 'play', cardId: selectedCard.id });
            setSelectedCardId(null);
          }}
        >
          {!canPlay ? 'รอคู่แข่ง' : selectedCard ? 'เล่นลงเส้นทาง' : 'เลือกการ์ดก่อน'}
        </Button>
      </>
    );
  } else if (canDraw) {
    hint = 'แตะกองจั่ว หรือกองทิ้งที่ไฮไลต์ (ห้ามจั่วใบที่เพิ่งทิ้ง)';
    buttons = (
      <Button
        type="button"
        size="lg"
        disabled={view.deckCount === 0}
        onClick={() => {
          setDrawFromRect(deckRef.current?.getBoundingClientRect() ?? null);
          send({ type: 'draw-deck' });
        }}
      >
        จั่วจากกอง
      </Button>
    );
  }

  const showHand = view.myHand.length > 0 && !isGameOver;

  return (
    <DndContext
      sensors={playSensors}
      collisionDetection={withHandSorting(pointerWithin)}
      autoScroll={false}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragCancel={finishDrag}
    >
      <GameTable
        className="lc-page lc-table"
        topBar={
          <GameTopBar
            title={LC_TITLE}
            meta={`รอบ ${view.roundNumber}/${view.totalRounds}`}
            turn={<TurnBanner tone={tone}>{turnText}</TurnBanner>}
            steps={
              <TurnSteps
                current={view.phase === 'playing' ? view.turnStep : null}
                steps={[
                  { id: 'play', label: 'เล่นหรือทิ้ง' },
                  { id: 'draw', label: 'จั่ว' },
                ]}
              />
            }
            onLeave={onLeave}
            onRestart={onRestart}
          />
        }
        seats={
          <SeatList
            myId={myId}
            ariaLabel="สถานะผู้เล่น Lost Cities"
            seats={view.players.map((p) => ({
              id: p.id,
              name: p.name,
              active: view.phase === 'playing' && p.id === view.currentPlayerId,
              status: `รอบนี้ ${p.projectedRoundScore >= 0 ? '+' : ''}${p.projectedRoundScore} · มือ ${p.handCount}`,
              trailing: (
                <span className="lc-seat" aria-label={`รวม ${p.totalScore} แต้ม`}>
                  {p.totalScore}
                  <small
                    className={cn(
                      p.projectedRoundScore < 0 && 'lc-score-neg',
                      p.projectedRoundScore > 0 && 'lc-score-pos',
                    )}
                  >
                    {p.projectedRoundScore >= 0 ? '+' : ''}
                    {p.projectedRoundScore}
                  </small>
                </span>
              ),
            }))}
          />
        }
        actions={
          <ActionBar className="lc-actions" hint={hint} steady>
            {buttons}
          </ActionBar>
        }
        dock={showHand ? <div className="lc-hand-space" /> : undefined}
      >
        <section className="lc-board">
          {opponent ? (
            <div>
              <p className="lc-row-label">คู่แข่ง · {opponent.name}</p>
              <div className="lc-expeditions" aria-label={`เส้นทางของ ${opponent.name}`}>
                {view.colours.map((colour) => (
                  <LostCitiesExpedition
                    key={`opp-${colour}`}
                    colour={colour}
                    cards={opponent.expeditions[colour] ?? []}
                    projectedScore={opponent.projectedByColour[colour] ?? 0}
                    mirror
                    animateMoves={animateMoves}
                  />
                ))}
              </div>
            </div>
          ) : null}

          <div>
            <p className="lc-row-label">กองทิ้ง · กองจั่วเหลือ {view.deckCount} ใบ</p>
            <LostCitiesMiddleRow
              colours={view.colours}
              discardTops={view.discardTops}
              discardCounts={view.discardCounts}
              deckCount={view.deckCount}
              justDiscardedColour={view.justDiscardedColour}
              legalDiscardDraws={view.legalDiscardDraws}
              canDraw={canDraw}
              playDiscardColour={canPlay ? (dragCard?.colour ?? null) : undefined}
              deckRef={deckRef}
              onDrawDeck={(origin) => {
                setDrawFromRect(origin);
                send({ type: 'draw-deck' });
              }}
              onDrawDiscard={(colour, origin) => {
                setDrawFromRect(origin);
                send({ type: 'draw-discard', colour });
              }}
            />
          </div>

          {me ? (
            <div>
              <p className="lc-row-label">เส้นทางของคุณ</p>
              <div className="lc-expeditions" aria-label="เส้นทางของคุณ">
                {view.colours.map((colour) => {
                  const cards = me.expeditions[colour] ?? [];
                  const column = (
                    <LostCitiesExpedition
                      key={`me-${colour}`}
                      colour={colour}
                      cards={cards}
                      projectedScore={me.projectedByColour[colour] ?? 0}
                      animateMoves={animateMoves}
                    />
                  );
                  if (!canPlay) return column;
                  const sameColour = dragCard?.colour === colour;
                  const legal =
                    dragCard != null && sameColour && canPlayOnExpedition(cards, dragCard).ok;
                  return (
                    <LostCitiesPlayDrop
                      key={`me-${colour}`}
                      id={expeditionDropId(colour)}
                      enabled={legal}
                      muted={dragCard != null && sameColour && !legal}
                    >
                      {column}
                    </LostCitiesPlayDrop>
                  );
                })}
              </div>
            </div>
          ) : null}
        </section>
      </GameTable>

      {showHand ? (
        <PlayerHand
          {...handOrder}
          onReorder={canPlay ? undefined : handOrder.onReorder}
          cards={view.myHand}
          getCardId={(c: LostCitiesCard) => c.id}
          dragMode={canPlay ? 'play' : 'reorder'}
          dockPeek
          draggableIdPrefix={LC_HAND_PREFIX}
          selectedIds={selectedCardId ? [selectedCardId] : []}
          onSelectToggle={canPlay ? onHandSelect : undefined}
          disabledCardIds={canPlay ? [] : view.myHand.map((c) => c.id)}
          getPreview={(c) => ({
            src: lostCitiesCardImage(c),
            alt: lostCitiesCardAlt(c),
            caption: lostCitiesCardAlt(c),
          })}
          renderCard={({ card }) => <LostCitiesCardFace card={card} className="!w-full" />}
          drawAnimation={{
            newlyDrawnIds: newlyDrawn,
            drawFromRect,
            drawFromRef: deckRef,
          }}
          className="lc-hand"
          aria-label="มือของคุณ"
        />
      ) : null}

      <DragOverlay dropAnimation={null}>
        {dragCard ? (
          <div className="lc-drag-overlay">
            <LostCitiesCardFace card={dragCard} className="!w-full" />
          </div>
        ) : null}
      </DragOverlay>

      {view.phase === 'round_end' && view.latestRoundScore ? (
        <LostCitiesRoundEnd
          score={view.latestRoundScore}
          colours={view.colours}
          myId={myId}
          alreadyAcked={view.roundAcks.includes(myId)}
          waitingNames={waitingNames.filter((n) => n !== me?.name)}
          onAck={() => send({ type: 'ack-round' })}
        />
      ) : null}

      {isGameOver ? (
        <LostCitiesGameOver view={view} myId={myId} onLeave={onLeave} onRestart={onRestart} />
      ) : null}
    </DndContext>
  );
}
