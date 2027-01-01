import {
  DndContext,
  DragOverlay,
  pointerWithin,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { Volume2, VolumeX } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { UpOrDownAction, UpOrDownPlayerView } from 'shared';
import {
  ActionBar,
  GameTable,
  GameTopBar,
  SeatList,
  TurnBanner,
  TurnSteps,
  type TurnBannerTone,
} from '../../components/game-kit';
import { GameOverModal } from '../../components/game-shell';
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
import { UOD_TITLE, upOrDownCardAlt, upOrDownCardImage } from './art';
import { DEFAULT_UP_OR_DOWN_LAYOUT } from './boardLayout';
import { UpOrDownCardFace } from './components/UpOrDownCardFace';
import { UpOrDownDisplay } from './components/UpOrDownDisplay';
import { UOD_DISPLAY_DROP_ID, UpOrDownDisplayDrop } from './components/UpOrDownDisplayDrop';
import { UpOrDownGameOverBody } from './components/UpOrDownGameOverBody';
import { UpOrDownPlayerTabs } from './components/UpOrDownPlayerTabs';
import { UpOrDownPendingDrag } from './components/UpOrDownPendingDrag';
import { buildUpOrDownRosterSeats } from './components/upOrDownRosterSeats';
import { isUodPlaceNewDropId, parseUodPlaceColDropId, UOD_PENDING_DRAG_ID } from './placeDropIds';
import { useUpOrDownMotion } from './useUpOrDownMotion';
import './up-or-down.css';

type Props = {
  gameState: UpOrDownPlayerView;
  myId: string;
  sendAction: (action: unknown) => void;
  onLeave: () => void;
  onRestart?: () => void;
};

const HAND_PREFIX = 'uod-hand';

/** Below the kit's tablet breakpoint the two draw piles sit under the ring, not inside it. */
function useIsPhone() {
  const [phone, setPhone] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 47.99rem)');
    const sync = () => setPhone(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);
  return phone;
}

export function UpOrDownGame({ gameState, myId, sendAction, onLeave, onRestart }: Props) {
  const view = gameState;
  const handOrder = useHandOrder();
  const playSensors = usePlayDragSensors();
  const faceDownRef = useRef<HTMLElement | null>(null);
  const suppressClickRef = useRef(false);
  const [drawFromRect, setDrawFromRect] = useState<DOMRect | null>(null);
  const [dragCard, setDragCard] = useState<number | null>(null);
  const phone = useIsPhone();
  useLockBodyScroll(dragCard != null);

  const isMyTurn = view.phase === 'playing' && view.currentPlayerId === myId && view.canAct;
  const canPlay = isMyTurn && view.turnStep === 'play';
  const canTake = isMyTurn && view.turnStep === 'take';
  const canPlace = isMyTurn && view.turnStep === 'place';
  const canDraw = isMyTurn && view.turnStep === 'draw';
  const isGameOver = view.phase === 'game_over';
  const showHand = view.myHand.length > 0;

  useYourTurnToast(isMyTurn && !isGameOver, !isGameOver);

  // Phone: ring and columns are stacked, so bring the part this step uses into view.
  const boardRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!phone || !isMyTurn) return;
    const zone = view.turnStep === 'place' ? '.uod-player-tabs' : '.uod-ring-zone';
    boardRef.current?.querySelector(zone)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [phone, isMyTurn, view.turnStep]);

  const motion = useUpOrDownMotion(view, myId);

  const activePlayer = view.players.find((p) => p.id === view.currentPlayerId);
  const rosterSeats = useMemo(() => buildUpOrDownRosterSeats(view), [view]);
  const iWon = Boolean(view.result?.winners.includes(myId));

  const handIds = useMemo(() => view.myHand.map(String), [view.myHand]);
  const newlyDrawn = useNewlyDrawnCardIds(handIds);

  const send = (action: UpOrDownAction) => sendAction(action);

  useEffect(() => {
    setDragCard(null);
  }, [view.turnStep, view.currentPlayerId, view.phase]);

  const finishDrag = useCallback(() => {
    setDragCard(null);
    window.setTimeout(() => {
      suppressClickRef.current = false;
    }, 0);
  }, []);

  const onDragStart = useCallback(
    (event: DragStartEvent) => {
      const id = String(event.active.id);
      if (canPlace && id === UOD_PENDING_DRAG_ID && view.pendingCard != null) {
        suppressClickRef.current = true;
        setDragCard(view.pendingCard);
        return;
      }
      if (!canPlay) return;
      if (!id.startsWith(`${HAND_PREFIX}-`)) return;
      const card = Number(id.slice(HAND_PREFIX.length + 1));
      if (!view.myHand.includes(card)) return;
      suppressClickRef.current = true;
      setDragCard(card);
    },
    [canPlace, canPlay, view.myHand, view.pendingCard],
  );

  const onDragEnd = useCallback(
    (event: DragEndEvent) => {
      const id = String(event.active.id);
      finishDrag();
      const overId = event.over?.id?.toString();
      if (!overId) return;

      if (canPlay && overId === UOD_DISPLAY_DROP_ID && id.startsWith(`${HAND_PREFIX}-`)) {
        const card = Number(id.slice(HAND_PREFIX.length + 1));
        if (view.myHand.includes(card)) sendAction({ type: 'play-card', card });
        return;
      }

      if (!canPlace || id !== UOD_PENDING_DRAG_ID || view.pendingCard == null) return;
      if (isUodPlaceNewDropId(overId) && view.canStartNewColumn && !view.mustDiscardColumn) {
        sendAction({ type: 'start-column' });
        return;
      }
      const columnIndex = parseUodPlaceColDropId(overId);
      if (columnIndex != null && view.legalColumnIndices.includes(columnIndex)) {
        sendAction({ type: 'place-column', columnIndex });
      }
    },
    [
      canPlace,
      canPlay,
      finishDrag,
      sendAction,
      view.canStartNewColumn,
      view.legalColumnIndices,
      view.mustDiscardColumn,
      view.myHand,
      view.pendingCard,
    ],
  );

  const playCard = useCallback(
    (id: string) => {
      if (!canPlay || suppressClickRef.current) return;
      const card = Number(id);
      if (view.myHand.includes(card)) sendAction({ type: 'play-card', card });
    },
    [canPlay, sendAction, view.myHand],
  );

  const activeName = activePlayer?.name ?? '…';
  let tone: TurnBannerTone = 'other';
  let turnText: string;
  if (isGameOver) {
    tone = 'waiting';
    turnText = 'เกมจบแล้ว';
  } else if (isMyTurn) {
    tone = 'you';
    turnText = `ตาของคุณ — ${
      view.turnStep === 'play'
        ? 'เล่นการ์ด 1 ใบ'
        : view.turnStep === 'take'
          ? 'เก็บใบข้างเคียง'
          : view.turnStep === 'place'
            ? view.mustDiscardColumn
              ? 'ต้องทิ้งคอลัมน์ก่อน'
              : 'วางลงคอลัมน์'
            : 'จั่ว 1 ใบ'
    }`;
  } else {
    turnText = `ตาของ ${activeName}`;
  }

  const hint = (() => {
    if (isGameOver) return view.result?.reason ?? 'เกมจบแล้ว';
    if (!isMyTurn) return view.lastEvent || `รอ ${activeName}…`;
    switch (view.turnStep) {
      case 'play':
        return 'ลากการ์ดจากมือไปวางในวงแสดง หรือแตะการ์ดเพื่อเล่น';
      case 'take':
        return 'เลือกใบข้างเคียงของใบที่เพิ่งเล่น';
      case 'place':
        return view.mustDiscardColumn
          ? 'ทิ้งคอลัมน์หนึ่งกอง แล้วเริ่มคอลัมน์ใหม่ด้วยใบที่เก็บ'
          : 'แตะหรือลากใบที่เก็บไปวางในคอลัมน์ที่ไฮไลต์';
      case 'draw':
        return 'จั่วจากกองคว่ำหรือกองหงาย';
      default:
        return view.lastEvent;
    }
  })();

  const lengthLabel = view.gameLength === 'short' ? 'เกมสั้น' : 'ปกติ';
  const placing = canPlace && view.pendingCard != null;

  const display = (
    <UpOrDownDisplay
      layout={DEFAULT_UP_OR_DOWN_LAYOUT}
      fluid
      display={view.display}
      justPlayedIndex={view.justPlayedIndex}
      legalNeighborIndices={view.legalNeighborIndices}
      faceDownCount={view.faceDownCount}
      faceUpCount={view.faceUpCount}
      faceUpTopCard={view.faceUpTopCard}
      canTake={canTake}
      canDraw={canDraw}
      stacksOnMobile={phone}
      faceDownRef={faceDownRef}
      onTake={(displayIndex) => send({ type: 'take-neighbor', displayIndex })}
      onDrawFaceDown={(origin) => {
        setDrawFromRect(origin);
        send({ type: 'draw-face-down' });
      }}
      onDrawFaceUp={(origin) => {
        setDrawFromRect(origin);
        send({ type: 'draw-face-up' });
      }}
    />
  );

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
        className="uod-page"
        topBar={
          <GameTopBar
            title={UOD_TITLE}
            meta={`${lengthLabel} · คว่ำ ${view.faceDownCount} · หงาย ${view.faceUpCount}`}
            turn={<TurnBanner tone={tone}>{turnText}</TurnBanner>}
            steps={
              <TurnSteps
                current={isGameOver ? null : view.turnStep}
                steps={[
                  { id: 'play', label: 'เล่นการ์ด' },
                  { id: 'take', label: 'เก็บใบข้างเคียง' },
                  { id: 'place', label: 'วางลงคอลัมน์' },
                  { id: 'draw', label: 'จั่ว' },
                ]}
              />
            }
            actions={
              <Button
                variant="ghost"
                size="sm"
                aria-label={motion.sound ? 'ปิดเสียง' : 'เปิดเสียง'}
                aria-pressed={motion.sound}
                onClick={motion.toggleSound}
              >
                {motion.sound ? (
                  <Volume2 size={18} aria-hidden />
                ) : (
                  <VolumeX size={18} aria-hidden />
                )}
              </Button>
            }
            onLeave={onLeave}
            onRestart={onRestart}
          />
        }
        seats={<SeatList myId={myId} ariaLabel="สถานะผู้เล่น Up or Down?" seats={rosterSeats} />}
        actions={
          <ActionBar
            className="uod-actions"
            hint={hint}
            tray={
              placing && view.pendingCard != null ? (
                <span className="uod-tray">
                  <UpOrDownPendingDrag card={view.pendingCard} />
                  <span className="uod-tray__label">ใบที่เก็บ: {view.pendingCard}</span>
                </span>
              ) : undefined
            }
            inline
            steady
          />
        }
        dock={showHand ? <div className="uod-hand-space" /> : undefined}
      >
        <div ref={boardRef} className="uod-board">
          <div className="uod-ring-zone">
            {canPlay ? (
              <UpOrDownDisplayDrop enabled dragging={dragCard != null}>
                {display}
              </UpOrDownDisplayDrop>
            ) : (
              display
            )}
          </div>

          <UpOrDownPlayerTabs
            players={view.players}
            myId={myId}
            currentPlayerId={view.currentPlayerId}
            canPlace={canPlace}
            pendingCard={view.pendingCard}
            legalColumnIndices={view.legalColumnIndices}
            canStartNew={view.canStartNewColumn}
            mustDiscard={view.mustDiscardColumn}
            dndEnabled={placing}
            onPlace={(columnIndex) => send({ type: 'place-column', columnIndex })}
            onStart={() => send({ type: 'start-column' })}
            onDiscardColumn={(columnIndex) => send({ type: 'discard-column', columnIndex })}
          />
        </div>
      </GameTable>

      {showHand ? (
        <PlayerHand
          {...handOrder}
          onReorder={canPlay || canPlace ? undefined : handOrder.onReorder}
          cards={view.myHand}
          getCardId={(n: number) => String(n)}
          dragMode={canPlay ? 'play' : canPlace ? 'none' : 'reorder'}
          dockPeek
          draggableIdPrefix={HAND_PREFIX}
          selectedIds={[]}
          onSelectToggle={canPlay ? playCard : undefined}
          disabledCardIds={canPlay ? [] : view.myHand.map(String)}
          getPreview={(n) => ({
            src: upOrDownCardImage(n),
            alt: upOrDownCardAlt(n),
            caption: upOrDownCardAlt(n),
          })}
          renderCard={({ card }) => <UpOrDownCardFace n={card} className="!w-full" />}
          drawAnimation={{
            newlyDrawnIds: newlyDrawn,
            drawFromRect,
            drawFromRef: faceDownRef,
          }}
          className="uod-player-hand"
          aria-label="มือของคุณ"
        />
      ) : null}

      <DragOverlay dropAnimation={null}>
        {dragCard != null ? (
          <div className="uod-drag-overlay">
            <UpOrDownCardFace n={dragCard} className="!w-full" />
          </div>
        ) : null}
      </DragOverlay>

      {isGameOver ? (
        <GameOverModal
          titleId="uod-game-over"
          gameId="up-or-down"
          onLeave={onLeave}
          onRestart={onRestart}
          tone={iWon ? 'win' : 'lose'}
        >
          <UpOrDownGameOverBody view={view} myId={myId} />
        </GameOverModal>
      ) : null}
    </DndContext>
  );
}
