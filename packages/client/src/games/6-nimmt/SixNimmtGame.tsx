import { useCallback, useEffect, useMemo, useState } from 'react';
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
import { GameSoundButton } from '../../components/game-motion/GameSoundButton';
import { GameOverModal, GamePlayHeader, GameShell } from '../../components/game-shell';
import {
  PlayerHand,
  useHandOrder,
  usePlayDragSensors,
  withHandSorting,
} from '../../components/player-hand';
import { PlayerStatusRail } from '../../components/player-status';
import { Button, Dialog } from '../../components/ui';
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
import { SixNimmtPlaceArea, type SixNimmtPlaceSlot } from './SixNimmtPlaceArea';
import { SN_PLAY_DROP_ID, SixNimmtPlayDropzone } from './SixNimmtPlayDropzone';
import { SixNimmtTakeNotice } from './SixNimmtTakeNotice';
import { buildSixNimmtRosterSeats, sixNimmtRailMeta } from './sixNimmtRosterSeats';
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

/** Full revealed hand: card height + lift room + dock padding. */
const SIX_NIMMT_HAND_RESERVE =
  'calc(clamp(120px, 12vw, 180px) * 88 / 63 * 1.22 + 2.75rem + env(safe-area-inset-bottom, 0px))';

export function SixNimmtGame({ gameState, myId, sendAction, onLeave, onRestart }: Props) {
  const view = gameState;
  const motion = useSixNimmtMotion(view);
  const placeFlight = useSixNimmtPlaceFlight(view);
  const takeNotice = placeFlight.noticeStep;
  const handOrder = useHandOrder();
  const playSensors = usePlayDragSensors();
  const narrow = useIsNarrow();
  const layout = narrow ? MOBILE_SIX_NIMMT_LAYOUT : DEFAULT_SIX_NIMMT_LAYOUT;
  const rosterSeats = useMemo(() => buildSixNimmtRosterSeats(view), [view]);
  const [pendingCard, setPendingCard] = useState<number | null>(null);
  const [dragCard, setDragCard] = useState<number | null>(null);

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
  const iWon = Boolean(view.result?.winners.includes(myId));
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
        revealedCard != null &&
          (placeFlight.flying ? faceUpIds.has(playerId) : chooseReveal),
      ),
      departed: placeFlight.flying && departedIds.has(playerId),
    };
  });
  const showPlaceArea =
    canSelect || placeFlight.flying || view.phase === 'choose_row' || view.pendingQueue.length > 0;

  const subtitle =
    view.phase === 'game_over'
      ? 'เกมจบแล้ว'
      : view.phase === 'round_end'
        ? `จบรอบ ${view.roundNo}`
        : view.phase === 'choose_row'
          ? isChoosing
            ? `เลือกแถวสำหรับ ${view.choosingCard}`
            : `รอ ${view.players.find((p) => p.id === view.choosingPlayerId)?.name ?? '…'} เลือกแถว`
          : canSelect
            ? pendingCard != null
              ? `ลาก ${pendingCard} ไปวางบนโต๊ะ`
              : 'เลือกการ์ด แล้วลากไปวางบนโต๊ะ'
            : `รอผู้เล่นเลือก · ตา ${view.turnNo}/10`;

  return (
    <GameShell
      className="sn-page"
      style={{
        paddingBottom: view.hand.length > 0 ? SIX_NIMMT_HAND_RESERVE : undefined,
      }}
    >
      <GamePlayHeader
        title={SIX_NIMMT_UI_TITLE}
        subtitle={
          <span className="inline-flex flex-wrap items-center gap-2">
            <span>
              รอบ {view.roundNo} · ตา {view.turnNo}/10 · เป้า {targetLabel(view.targetScore)}
            </span>
            <span aria-hidden>·</span>
            <span>{subtitle}</span>
          </span>
        }
        onLeave={onLeave}
        onRestart={onRestart}
        leaveLabel={isGameOver ? 'full' : 'short'}
      />

      <PlayerStatusRail
        ref={motion.ref}
        seats={rosterSeats}
        myId={myId}
        ariaLabel="สถานะผู้เล่น 6 nimmt!"
        storageKey="6-nimmt.rail"
        headerActions={<GameSoundButton sound={motion.sound} mute={motion.mute} />}
        meta={<p className="sn-rail-meta">{sixNimmtRailMeta(view)}</p>}
      />

      <DndContext
        sensors={playSensors}
        collisionDetection={withHandSorting(pointerWithin)}
        onDragStart={onDragStart}
        onDragEnd={onDragEnd}
        onDragCancel={onDragCancel}
      >
        <SixNimmtPlayDropzone
          disabled={!canSelect}
          active={canSelect && (pendingCard != null || dragCard != null)}
          style={{
            backgroundImage: `linear-gradient(180deg, rgba(12,18,12,0.55), rgba(12,18,12,0.72)), url(${SIX_NIMMT_TABLE_BG})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            padding: `${layout.tablePadRem}rem`,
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
                    aria-label={`แถว ${rowIndex + 1}`}
                  >
                    <span className="sn-row__label">{rowIndex + 1}</span>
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
                  </div>
                );
              })}
            </div>
          </div>

          {view.lastTurnResolution.length > 0 &&
          view.phase === 'select_card' &&
          !placeFlight.flying ? (
            <div className="sn-last-turn mt-3 rounded-lg bg-black/35 p-2 text-sm text-white/90">
              <p className="m-0 mb-1 font-semibold">ผลตาที่แล้ว</p>
              <ul className="m-0 list-none space-y-0.5 p-0">
                {view.lastTurnResolution.map((step) => {
                  const name =
                    view.players.find((p) => p.id === step.playerId)?.name ?? step.playerId;
                  return (
                    <li key={step.seq}>
                      {name} วาง {step.card} → แถว {step.targetRow + 1}
                      {step.tookRow
                        ? ` · เก็บ ${step.takenCards.length} ใบ (+${step.bullheadsGained})`
                        : ''}
                      {step.wasLowCardChoice ? ' · เลือกแถว' : ''}
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}
        </SixNimmtPlayDropzone>

        {view.hand.length > 0 ? (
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
      </DndContext>

      {takeNotice ? (
        <SixNimmtTakeNotice
          step={takeNotice}
          playerName={
            view.players.find((player) => player.id === takeNotice.playerId)?.name ??
            takeNotice.playerId
          }
        />
      ) : null}

      {view.phase === 'choose_row' && !takeNotice && !placeFlight.flying ? (
        <Dialog
          open
          onOpenChange={() => {}}
          dismissible={false}
          aria-labelledby="sn-choose-title"
          overlayClassName="room-night-dialog-overlay"
          contentClassName="room-night-dialog sn-choose-dialog rounded-card border border-rule bg-paper-2 p-4"
        >
          <div className="sn-choose-head">
            {view.choosingCard != null ? (
              <div className="sn-choose-head__card">
                <SixNimmtCard value={view.choosingCard} />
              </div>
            ) : null}
            <div>
              <h2 id="sn-choose-title" className="mb-2 text-lg font-semibold">
                {isChoosing
                  ? `เลือกแถวสำหรับการ์ด ${view.choosingCard}`
                  : `รอเลือกแถวสำหรับ ${view.choosingCard}`}
              </h2>
              <p className="mb-0 text-sm text-[var(--text-muted)]">
                การ์ดต่ำกว่าทุกแถว — เก็บทั้งแถวที่เลือก แล้ววางการ์ดเป็นใบแรกของแถวนั้น
              </p>
            </div>
          </div>
          <div className="sn-choose-grid">
            {view.rows.map((row, rowIndex) => {
              const bulls = row.reduce((s, c) => s + bullheadsForCard(c), 0);
              return (
                <button
                  key={rowIndex}
                  type="button"
                  disabled={!isChoosing}
                  className={cn(
                    'sn-choose-row rounded-lg border border-white/15 bg-black/30 p-3 text-left transition',
                    isChoosing && 'hover:border-[var(--sn-highlight)] hover:bg-black/45',
                    !isChoosing && 'opacity-70',
                  )}
                  onClick={() => {
                    if (!isChoosing) return;
                    send({ type: 'choose_row', rowIndex: rowIndex as 0 | 1 | 2 | 3 });
                  }}
                >
                  <div className="mb-2 flex items-center justify-between text-sm font-semibold">
                    <span>แถว {rowIndex + 1}</span>
                    <span className="inline-flex items-center gap-1">
                      <img
                        src={SIX_NIMMT_BULLHEAD}
                        alt=""
                        className="h-4 w-4 object-contain"
                        aria-hidden
                      />
                      {bulls}
                    </span>
                  </div>
                  <div className="sn-choose-row__cards">
                    {row.map((c) => (
                      <SixNimmtCard key={c} value={c} />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </Dialog>
      ) : null}

      {view.phase === 'round_end' ? (
        <Dialog
          open
          onOpenChange={() => {}}
          dismissible={false}
          aria-labelledby="sn-round-title"
          overlayClassName="room-night-dialog-overlay"
          contentClassName="room-night-dialog max-w-lg rounded-card border border-rule bg-paper-2 p-4"
        >
          <h2 id="sn-round-title" className="mb-2 text-center text-lg font-semibold">
            สรุปรอบ {view.roundNo}
          </h2>
          <ul className="m-0 mb-3 list-none space-y-1 p-0">
            {[...view.players]
              .sort((a, b) => a.totalPenalty - b.totalPenalty)
              .map((p) => (
                <li
                  key={p.id}
                  className="flex items-center justify-between rounded-md bg-black/25 px-2 py-1.5 text-sm"
                >
                  <span>
                    {p.name}
                    {p.id === myId ? ' (คุณ)' : ''}
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold">
                    <img
                      src={SIX_NIMMT_BULLHEAD}
                      alt=""
                      className="h-3.5 w-3.5 object-contain"
                      aria-hidden
                    />
                    {p.totalPenalty}
                    <span className="font-normal text-[var(--text-muted)]">
                      (+{p.roundPenalty})
                    </span>
                  </span>
                </li>
              ))}
          </ul>
          <Button
            type="button"
            disabled={view.roundAcks.includes(myId)}
            onClick={() => send({ type: 'ack_round' })}
            className="w-full"
          >
            {view.roundAcks.includes(myId) ? 'รอผู้เล่นอื่น…' : 'รับทราบ'}
          </Button>
        </Dialog>
      ) : null}

      {isGameOver ? (
        <GameOverModal
          titleId="sn-game-over"
          gameId="6-nimmt"
          onLeave={onLeave}
          onRestart={onRestart}
          tone={iWon ? 'win' : 'lose'}
        >
          <div className="space-y-2">
            <p className="m-0 text-center text-sm text-[var(--text-muted)]">
              {view.result?.reason}
            </p>
            <ul className="m-0 list-none space-y-1 p-0">
              {[...view.players]
                .sort((a, b) => a.totalPenalty - b.totalPenalty)
                .map((p, idx) => {
                  const won = view.result?.winners.includes(p.id);
                  return (
                    <li
                      key={p.id}
                      className={cn(
                        'flex items-center justify-between rounded-md px-2 py-1.5 text-sm',
                        won ? 'bg-emerald-500/20' : 'bg-black/25',
                      )}
                    >
                      <span>
                        #{idx + 1} {p.name}
                        {p.id === myId ? ' (คุณ)' : ''}
                        {won ? ' 🏆' : ''}
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold">
                        <img
                          src={SIX_NIMMT_BULLHEAD}
                          alt=""
                          className="h-3.5 w-3.5 object-contain"
                          aria-hidden
                        />
                        {p.totalPenalty}
                      </span>
                    </li>
                  );
                })}
            </ul>
          </div>
        </GameOverModal>
      ) : null}
    </GameShell>
  );
}
