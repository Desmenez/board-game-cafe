import {
  DndContext,
  DragOverlay,
  pointerWithin,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { UpOrDownAction, UpOrDownPlayerView } from 'shared';
import { GameSoundButton } from '../../components/game-motion/GameSoundButton';
import { GameOverModal, GamePlayHeader, GameShell } from '../../components/game-shell';
import {
  PlayerHand,
  useHandOrder,
  useLockBodyScroll,
  useNewlyDrawnCardIds,
  usePlayDragSensors,
  withHandSorting,
} from '../../components/player-hand';
import { PlayerStatusRail } from '../../components/player-status';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import { cn } from '../../utils/cn';
import { UOD_TITLE, upOrDownCardAlt, upOrDownCardImage } from './art';
import { DEFAULT_UP_OR_DOWN_LAYOUT, MOBILE_UP_OR_DOWN_LAYOUT } from './boardLayout';
import { UpOrDownCardFace } from './components/UpOrDownCardFace';
import { UpOrDownDisplay } from './components/UpOrDownDisplay';
import { UOD_DISPLAY_DROP_ID, UpOrDownDisplayDrop } from './components/UpOrDownDisplayDrop';
import { UpOrDownGameOverBody } from './components/UpOrDownGameOverBody';
import { UpOrDownPlayerTabs } from './components/UpOrDownPlayerTabs';
import { UpOrDownPendingDrag } from './components/UpOrDownPendingDrag';
import { buildUpOrDownRosterSeats } from './components/upOrDownRosterSeats';
import {
  isUodPlaceNewDropId,
  parseUodPlaceColDropId,
  UOD_PENDING_DRAG_ID,
} from './placeDropIds';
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

function useIsNarrow(max = 640) {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${max}px)`);
    const sync = () => setNarrow(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, [max]);
  return narrow;
}

export function UpOrDownGame({ gameState, myId, sendAction, onLeave, onRestart }: Props) {
  const view = gameState;
  const handOrder = useHandOrder();
  const playSensors = usePlayDragSensors();
  const faceDownRef = useRef<HTMLElement | null>(null);
  const suppressClickRef = useRef(false);
  const [drawFromRect, setDrawFromRect] = useState<DOMRect | null>(null);
  const [dragCard, setDragCard] = useState<number | null>(null);
  const narrow = useIsNarrow();
  const layout = narrow ? MOBILE_UP_OR_DOWN_LAYOUT : DEFAULT_UP_OR_DOWN_LAYOUT;
  useLockBodyScroll(dragCard != null);

  const isMyTurn = view.phase === 'playing' && view.currentPlayerId === myId && view.canAct;
  const canPlay = isMyTurn && view.turnStep === 'play';
  const canTake = isMyTurn && view.turnStep === 'take';
  const canPlace = isMyTurn && view.turnStep === 'place';
  const canDraw = isMyTurn && view.turnStep === 'draw';
  const dndActive = canPlay || (canPlace && view.pendingCard != null);
  const isGameOver = view.phase === 'game_over';
  const showHand = view.myHand.length > 0;

  useYourTurnToast(isMyTurn && !isGameOver, !isGameOver);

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

  const stepHint = (() => {
    if (isGameOver) return 'เกมจบแล้ว';
    if (!isMyTurn) return `รอ ${activePlayer?.name ?? '…'}…`;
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

  const display = (
    <UpOrDownDisplay
      layout={layout}
      display={view.display}
      justPlayedIndex={view.justPlayedIndex}
      legalNeighborIndices={view.legalNeighborIndices}
      faceDownCount={view.faceDownCount}
      faceUpCount={view.faceUpCount}
      faceUpTopCard={view.faceUpTopCard}
      canTake={canTake}
      canDraw={canDraw}
      stacksOnMobile={narrow}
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

  const tableAndHand = (
    <>
      <section className="card uod-table p-3 sm:p-5">
        <p className={cn('uod-hint', isMyTurn && 'uod-hint--active')} aria-live="polite">
          {stepHint}
        </p>

        <div className="uod-display-block">
          <p className="uod-section-label">วงแสดง</p>
          {canPlay ? (
            <UpOrDownDisplayDrop enabled dragging={dragCard != null}>
              {display}
            </UpOrDownDisplayDrop>
          ) : (
            display
          )}
        </div>

        {canPlace && view.pendingCard != null ? (
          <div className="uod-pending">
            <UpOrDownPendingDrag card={view.pendingCard} />
            <div>
              <div className="text-sm font-medium">ใบที่เก็บ: {view.pendingCard}</div>
              <div className="text-xs text-[var(--text-muted)]">
                แตะคอลัมน์ที่ไฮไลต์ หรือลากใบนี้ไปวาง · เปิดคอลัมน์ใหม่ หรือกด «ทิ้งคอลัมน์»
              </div>
            </div>
          </div>
        ) : null}

        <UpOrDownPlayerTabs
          players={view.players}
          myId={myId}
          currentPlayerId={view.currentPlayerId}
          canPlace={canPlace}
          pendingCard={view.pendingCard}
          legalColumnIndices={view.legalColumnIndices}
          canStartNew={view.canStartNewColumn}
          mustDiscard={view.mustDiscardColumn}
          dndEnabled={canPlace && view.pendingCard != null}
          onPlace={(columnIndex) => send({ type: 'place-column', columnIndex })}
          onStart={() => send({ type: 'start-column' })}
          onDiscardColumn={(columnIndex) => send({ type: 'discard-column', columnIndex })}
        />
      </section>

      {showHand ? (
        <>
          <div className="uod-hand-clearance" aria-hidden />
          <PlayerHand
            {...handOrder}
            onReorder={canPlace ? undefined : handOrder.onReorder}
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
        </>
      ) : null}
    </>
  );

  return (
    <GameShell className="uod-page">
      <GamePlayHeader
        title={UOD_TITLE}
        subtitle={
          <span className="inline-flex flex-wrap items-center gap-2">
            <span>{lengthLabel}</span>
            <span aria-hidden>·</span>
            <span>
              {isGameOver ? 'เกมจบแล้ว' : isMyTurn ? 'ตาคุณ' : `รอ ${activePlayer?.name ?? '…'}`}
            </span>
          </span>
        }
        onLeave={onLeave}
        onRestart={onRestart}
        leaveLabel={isGameOver ? 'full' : 'short'}
        trailing={
          <span
            className="max-w-[12rem] truncate text-sm text-[var(--text-muted)]"
            title={view.lastEvent}
          >
            {view.lastEvent}
          </span>
        }
      />

      <PlayerStatusRail
        ref={motion.ref}
        myId={myId}
        ariaLabel="สถานะผู้เล่น Up or Down?"
        seats={rosterSeats}
        storageKey="up-or-down.rail"
        headerActions={<GameSoundButton sound={motion.sound} mute={motion.mute} />}
      />

      {dndActive ? (
        <DndContext
          sensors={playSensors}
          collisionDetection={canPlay ? withHandSorting(pointerWithin) : pointerWithin}
          autoScroll={false}
          onDragStart={onDragStart}
          onDragEnd={onDragEnd}
          onDragCancel={finishDrag}
        >
          {tableAndHand}
          <DragOverlay dropAnimation={null}>
            {dragCard != null ? (
              <div className="uod-drag-overlay">
                <UpOrDownCardFace n={dragCard} className="!w-full" />
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      ) : (
        tableAndHand
      )}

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
    </GameShell>
  );
}
