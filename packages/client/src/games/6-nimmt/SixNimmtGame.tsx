import { useCallback, useEffect, useMemo, useState, type ReactNode, type RefObject } from 'react';
import {
  DndContext,
  DragOverlay,
  pointerWithin,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import {
  SIX_NIMMT_ROW_MAX_BEFORE_TAKE,
  bullheadsForCard,
  type SixNimmtAction,
  type SixNimmtPlayerView,
} from 'shared';
import {
  ActionBar,
  GameTable,
  GameTopBar,
  SeatList,
  TurnBanner,
  type TurnBannerTone,
} from '../../components/game-kit';
import { GameSoundButton } from '../../components/game-motion/GameSoundButton';
import {
  PlayerHand,
  useHandOrder,
  useLockBodyScroll,
  usePlayDragSensors,
  withHandSorting,
} from '../../components/player-hand';
import { Button } from '../../components/ui';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import { cn } from '../../utils/cn';
import {
  SIX_NIMMT_BULLHEAD,
  SIX_NIMMT_TABLE_BG,
  SIX_NIMMT_UI_TITLE,
  sixNimmtCardAlt,
  sixNimmtCardImage,
} from './art';
import { DEFAULT_SIX_NIMMT_LAYOUT, MOBILE_SIX_NIMMT_LAYOUT } from './boardLayout';
import { SixNimmtCard } from './SixNimmtCard';
import { SixNimmtGameOver, SixNimmtRoundSummary } from './SixNimmtEndings';
import { SixNimmtPlaceArea, type SixNimmtPlaceSlot } from './SixNimmtPlaceArea';
import { SN_PLAY_DROP_ID, SixNimmtPlayDropzone } from './SixNimmtPlayDropzone';
import { SixNimmtTakeNotice } from './SixNimmtTakeNotice';
import { useSixNimmtMotion } from './useSixNimmtMotion';
import { useSixNimmtPlaceFlight } from './useSixNimmtPlaceFlight';
import './six-nimmt.css';

const HAND_PREFIX = 'hand';

type Props = {
  gameState: SixNimmtPlayerView;
  myId: string;
  sendAction: (action: unknown) => void;
  onLeave: () => void;
  onRestart?: () => void;
};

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

function targetLabel(target: SixNimmtPlayerView['targetScore']): string {
  if (target === 'single_round') return '1 รอบ';
  return `${target} หัววัว`;
}

export function SixNimmtGame({ gameState, myId, sendAction, onLeave, onRestart }: Props) {
  const view = gameState;
  const motion = useSixNimmtMotion(view);
  const placeFlight = useSixNimmtPlaceFlight(view);
  const takeNotice = placeFlight.noticeStep;
  const handOrder = useHandOrder();
  const playSensors = usePlayDragSensors();
  const narrow = useIsNarrow();
  const layout = narrow ? MOBILE_SIX_NIMMT_LAYOUT : DEFAULT_SIX_NIMMT_LAYOUT;
  const [pendingCard, setPendingCard] = useState<number | null>(null);
  const [dragCard, setDragCard] = useState<number | null>(null);
  useLockBodyScroll(dragCard != null);

  /* A picked row belongs to one choice. */
  const rowStep = `${view.roundNo}:${view.turnNo}:${view.choosingCard ?? ''}`;
  const [rowKey, setRowKey] = useState(rowStep);
  const [rowPick, setRowPick] = useState<number | null>(null);
  if (rowKey !== rowStep) {
    setRowKey(rowStep);
    setRowPick(null);
  }

  const isGameOver = view.phase === 'game_over';
  const canSelect = view.phase === 'select_card' && view.canAct && view.pendingQueue.length === 0;
  const isChoosing = view.phase === 'choose_row' && view.choosingPlayerId === myId;
  const isMyTurn = (canSelect || isChoosing) && !isGameOver;
  useYourTurnToast(isMyTurn, !isGameOver);

  const send = (action: SixNimmtAction) => sendAction(action);

  useEffect(() => {
    if (!canSelect) {
      setPendingCard(null);
      setDragCard(null);
      return;
    }
    if (pendingCard != null && !view.hand.includes(pendingCard)) setPendingCard(null);
  }, [canSelect, pendingCard, view.hand]);

  const playCard = useCallback(
    (card: number) => {
      if (!canSelect || !view.hand.includes(card)) return;
      sendAction({ type: 'select_card', card });
      setPendingCard(null);
    },
    [canSelect, sendAction, view.hand],
  );

  const onDragStart = useCallback(
    (event: DragStartEvent) => {
      if (!canSelect) return;
      const id = String(event.active.id);
      if (!id.startsWith(`${HAND_PREFIX}-`)) return;
      const card = Number(id.slice(HAND_PREFIX.length + 1));
      if (!view.hand.includes(card)) return;
      if (pendingCard != null && card !== pendingCard) return;
      setPendingCard(card);
      setDragCard(card);
    },
    [canSelect, pendingCard, view.hand],
  );

  const onDragEnd = useCallback(
    (event: DragEndEvent) => {
      const card = dragCard;
      setDragCard(null);
      if (card == null || !canSelect) return;
      if (event.over?.id === SN_PLAY_DROP_ID) playCard(card);
    },
    [canSelect, dragCard, playCard],
  );

  const onDragCancel = useCallback(() => setDragCard(null), []);
  const lastStep = view.lastTurnResolution[view.lastTurnResolution.length - 1];
  const hiddenCardSet = useMemo(() => new Set(placeFlight.hiddenCards), [placeFlight.hiddenCards]);
  const landedCardSet = useMemo(() => new Set(placeFlight.landedCards), [placeFlight.landedCards]);
  const faceUpIds = useMemo(() => new Set(placeFlight.faceUpIds), [placeFlight.faceUpIds]);
  const departedIds = useMemo(() => new Set(placeFlight.departedIds), [placeFlight.departedIds]);
  const revealedByPlayer = useMemo(() => {
    const map = new Map<string, number>();
    if (placeFlight.flying) {
      for (const step of placeFlight.freshSteps) map.set(step.playerId, step.card);
    }
    if (view.phase === 'choose_row' || view.pendingQueue.length > 0) {
      for (const play of view.pendingQueue) map.set(play.playerId, play.card);
      if (view.choosingPlayerId && view.choosingCard != null) {
        map.set(view.choosingPlayerId, view.choosingCard);
      }
    }
    return map;
  }, [
    placeFlight.flying,
    placeFlight.freshSteps,
    view.pendingQueue,
    view.phase,
    view.choosingPlayerId,
    view.choosingCard,
  ]);
  const placeSlots: SixNimmtPlaceSlot[] = view.playerOrder.map((playerId) => {
    const player = view.players.find((p) => p.id === playerId);
    const name = player?.name ?? playerId;
    const revealedCard = revealedByPlayer.get(playerId) ?? null;
    const locallyPlaced = playerId === myId && view.mySelectedCard != null;
    const placed = Boolean(player?.hasSelected) || locallyPlaced || revealedCard != null;
    const chooseReveal = view.phase === 'choose_row' || view.pendingQueue.length > 0;
    return {
      playerId,
      name,
      placed,
      card: revealedCard,
      faceUp: Boolean(
        revealedCard != null && (placeFlight.flying ? faceUpIds.has(playerId) : chooseReveal),
      ),
      departed: placeFlight.flying && departedIds.has(playerId),
    };
  });
  const showPlaceArea =
    canSelect || placeFlight.flying || view.phase === 'choose_row' || view.pendingQueue.length > 0;

  const nameOf = (id: string | null) => view.players.find((p) => p.id === id)?.name ?? '…';
  const selecting = view.phase === 'select_card' && view.pendingQueue.length === 0;
  const placedCount = view.players.filter((p) => p.hasSelected).length;
  /* Rows wait until the cards have landed and the "6!" notice is gone. */
  const canPickRow = isChoosing && !takeNotice && !placeFlight.flying;
  const pickedRow = canPickRow ? rowPick : null;
  const rowBulls = view.rows.map((row) => row.reduce((sum, c) => sum + bullheadsForCard(c), 0));

  /* ── Turn banner ── */
  let tone: TurnBannerTone = 'other';
  let turnText: string;
  if (isGameOver) {
    tone = 'waiting';
    turnText = 'เกมจบแล้ว';
  } else if (view.phase === 'round_end') {
    tone = 'waiting';
    turnText = `จบรอบ ${view.roundNo}`;
  } else if (view.phase === 'choose_row') {
    tone = isChoosing ? 'you' : 'other';
    turnText = isChoosing
      ? `เลือกแถวสำหรับ ${view.choosingCard}`
      : `รอ ${nameOf(view.choosingPlayerId)} เลือกแถว`;
  } else if (canSelect) {
    tone = 'you';
    turnText = 'เลือกการ์ดของคุณ';
  } else {
    tone = 'waiting';
    turnText = selecting ? `รอผู้เล่นเลือก · ${placedCount}/${view.players.length}` : 'กำลังลงไพ่';
  }

  /* ── Action bar ── */
  let hint: ReactNode = view.lastEvent || null;
  let buttons: ReactNode = null;
  if (view.phase === 'choose_row') {
    hint = 'การ์ดต่ำกว่าทุกแถว — เก็บทั้งแถวที่เลือก แล้ววางการ์ดเป็นใบแรกของแถวนั้น';
    if (isChoosing) {
      buttons = (
        <Button
          type="button"
          size="lg"
          disabled={pickedRow == null}
          onClick={() =>
            pickedRow != null && send({ type: 'choose_row', rowIndex: pickedRow as 0 | 1 | 2 | 3 })
          }
        >
          {pickedRow != null
            ? `เก็บแถว ${pickedRow + 1} (+${rowBulls[pickedRow]})`
            : 'เลือกแถวก่อน'}
        </Button>
      );
    }
  } else if (view.phase === 'select_card' && view.hand.length > 0) {
    if (canSelect) {
      hint =
        pendingCard != null
          ? `ลาก ${pendingCard} ไปวางบนโต๊ะ · หรือกดปุ่ม`
          : 'เลือกการ์ด แล้วลากไปวางบนโต๊ะ';
    } else if (view.mySelectedCard != null && selecting) {
      hint = `วางแล้ว · ${view.mySelectedCard} — รอผู้เล่นคนอื่น`;
    }
    buttons = (
      <Button
        type="button"
        size="lg"
        disabled={!canSelect || pendingCard == null}
        onClick={() => pendingCard != null && playCard(pendingCard)}
      >
        {!canSelect && view.mySelectedCard != null
          ? 'วางแล้ว'
          : pendingCard != null
            ? `เล่น ${pendingCard}`
            : 'เลือกการ์ดก่อน'}
      </Button>
    );
  }

  const seatStatus = (p: SixNimmtPlayerView['players'][number]) => {
    if (isGameOver) return undefined;
    if (view.phase === 'round_end') {
      return view.roundAcks.includes(p.id) ? 'รับทราบแล้ว' : 'รอยืนยันจบรอบ';
    }
    if (view.phase === 'choose_row') {
      return p.id === view.choosingPlayerId ? 'กำลังเลือกแถว' : 'รอเลือกแถว';
    }
    if (!selecting) return 'กำลังลงไพ่';
    return p.hasSelected ? `วางแล้ว · มือ ${p.handCount}` : `ยังไม่วาง · มือ ${p.handCount}`;
  };

  const showHand = view.hand.length > 0 && !isGameOver;

  return (
    <DndContext
      sensors={playSensors}
      collisionDetection={withHandSorting(pointerWithin)}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragCancel={onDragCancel}
    >
      <GameTable
        className={cn('sn-page', dragCard != null && 'sn-page--dragging')}
        topBar={
          <GameTopBar
            title={SIX_NIMMT_UI_TITLE}
            meta={`รอบ ${view.roundNo} · ตา ${view.turnNo}/10 · เป้า ${targetLabel(view.targetScore)}`}
            turn={<TurnBanner tone={tone}>{turnText}</TurnBanner>}
            actions={
              <span className="sn-sound">
                <GameSoundButton sound={motion.sound} mute={motion.mute} />
              </span>
            }
            onLeave={onLeave}
            onRestart={onRestart}
          />
        }
        seats={
          <SeatList
            myId={myId}
            ariaLabel="สถานะผู้เล่น 6 nimmt!"
            seats={view.players.map((p) => ({
              id: p.id,
              name: p.name,
              active: view.phase === 'choose_row' && p.id === view.choosingPlayerId,
              status: seatStatus(p),
              trailing: (
                <span
                  className="sn-seat"
                  data-seat={p.id}
                  data-wait={selecting && !p.hasSelected}
                  aria-label={`${p.totalPenalty} หัววัว รอบนี้ +${p.roundPenalty}`}
                >
                  <img src={SIX_NIMMT_BULLHEAD} alt="" aria-hidden />
                  {p.totalPenalty}
                  {p.roundPenalty > 0 ? <small>+{p.roundPenalty}</small> : null}
                </span>
              ),
            }))}
          />
        }
        actions={
          <ActionBar className="sn-actions" hint={hint} steady>
            {buttons}
          </ActionBar>
        }
        dock={showHand ? <div className="sn-hand-space" /> : undefined}
      >
        <div ref={motion.ref as RefObject<HTMLDivElement>} className="sn-stage">
          <SixNimmtPlayDropzone
            disabled={!canSelect}
            active={canSelect && (pendingCard != null || dragCard != null)}
            style={{
              backgroundImage: `linear-gradient(180deg, rgba(12,18,12,0.55), rgba(12,18,12,0.72)), url(${SIX_NIMMT_TABLE_BG})`,
              ['--sn-table-pad' as string]: `${layout.tablePadRem}rem`,
              ['--sn-card-max' as string]: `${layout.cardWidthRem}rem`,
              ['--sn-row-gap' as string]: `${layout.rowGapRem}rem`,
              ['--sn-slot-gap' as string]: `${layout.slotGapRem}rem`,
            }}
          >
            <div className="sn-board">
              {showPlaceArea ? <SixNimmtPlaceArea slots={placeSlots} /> : null}

              <div className="sn-rows" style={{ gap: `${layout.rowGapRem}rem` }}>
                {view.rows.map((row, rowIndex) => {
                  const atDanger = row.length >= SIX_NIMMT_ROW_MAX_BEFORE_TAKE;
                  return (
                    <div
                      key={rowIndex}
                      className="sn-row"
                      data-sn-row={rowIndex}
                      data-pickable={canPickRow}
                      data-picked={pickedRow === rowIndex}
                      aria-label={`แถว ${rowIndex + 1}`}
                    >
                      <span className="sn-row__label">
                        {rowIndex + 1}
                        <small title={`${rowBulls[rowIndex]} หัววัว`}>
                          <img src={SIX_NIMMT_BULLHEAD} alt="" aria-hidden />
                          {rowBulls[rowIndex]}
                        </small>
                      </span>
                      <div className="sn-row__slots" style={{ gap: `${layout.slotGapRem}rem` }}>
                        {Array.from({ length: SIX_NIMMT_ROW_MAX_BEFORE_TAKE }, (_, slot) => {
                          const card = row[slot];
                          return (
                            <div
                              key={slot}
                              className={cn('sn-slot', card != null && 'sn-slot--filled')}
                            >
                              {card != null ? (
                                <SixNimmtCard
                                  value={card}
                                  highlight={
                                    lastStep?.card === card && lastStep.targetRow === rowIndex
                                  }
                                  className={cn(
                                    hiddenCardSet.has(card) && 'sn-card--awaiting',
                                    landedCardSet.has(card) && 'sn-card--land',
                                  )}
                                />
                              ) : null}
                            </div>
                          );
                        })}
                        <div
                          className={cn('sn-slot', atDanger && 'sn-slot--danger')}
                          title={atDanger ? 'ใบถัดไปจะเก็บทั้งแถว!' : 'ช่องที่ 6 — อันตราย'}
                          aria-label={atDanger ? 'แถวเต็ม — ใบถัดไปเก็บทั้งแถว' : 'ช่องที่ 6'}
                        />
                      </div>
                      {canPickRow ? (
                        <button
                          type="button"
                          className="sn-row__pick"
                          aria-pressed={pickedRow === rowIndex}
                          aria-label={`เลือกแถว ${rowIndex + 1} · ${rowBulls[rowIndex]} หัววัว`}
                          onClick={() => setRowPick(rowIndex)}
                        />
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
          </SixNimmtPlayDropzone>
        </div>
      </GameTable>

      {showHand ? (
        <PlayerHand
          {...handOrder}
          cards={view.hand}
          getCardId={(n: number) => String(n)}
          dragMode={canSelect ? 'play' : 'none'}
          dragRequiresSelection
          dockPeek
          draggableIdPrefix={HAND_PREFIX}
          selectedIds={
            pendingCard != null
              ? [String(pendingCard)]
              : view.mySelectedCard != null
                ? [String(view.mySelectedCard)]
                : []
          }
          onSelectToggle={
            canSelect
              ? (id) => {
                  const card = Number(id);
                  if (!view.hand.includes(card)) return;
                  setPendingCard((current) => (current === card ? null : card));
                }
              : undefined
          }
          disabledCardIds={canSelect ? [] : view.hand.map(String)}
          getPreview={(n) => ({
            src: sixNimmtCardImage(n),
            alt: sixNimmtCardAlt(n),
            caption: `${n} · ${bullheadsForCard(n)} หัววัว`,
          })}
          renderCard={({ card, isSelected }) => (
            <SixNimmtCard
              value={card}
              highlight={isSelected}
              showBullBadge={false}
              className="!w-full"
            />
          )}
          className="sn-player-hand"
          aria-label="มือของคุณ"
        />
      ) : null}

      <DragOverlay dropAnimation={null}>
        {dragCard != null ? (
          <div className="sn-drag-overlay">
            <SixNimmtCard value={dragCard} highlight showBullBadge={false} />
          </div>
        ) : null}
      </DragOverlay>

      {takeNotice ? (
        <SixNimmtTakeNotice step={takeNotice} playerName={nameOf(takeNotice.playerId)} />
      ) : null}

      {view.phase === 'round_end' ? (
        <SixNimmtRoundSummary view={view} myId={myId} onAck={() => send({ type: 'ack_round' })} />
      ) : null}

      {isGameOver ? (
        <SixNimmtGameOver view={view} myId={myId} onLeave={onLeave} onRestart={onRestart} />
      ) : null}
    </DndContext>
  );
}
