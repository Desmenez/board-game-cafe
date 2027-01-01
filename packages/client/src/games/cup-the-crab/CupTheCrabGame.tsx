import {
  DndContext,
  DragOverlay,
  pointerWithin,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { useCallback, useMemo, useState, type ReactNode } from 'react';
import type { CupTheCrabAction, CupTheCrabCard, CupTheCrabPlayerView } from 'shared';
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
  usePlayDragSensors,
  withHandSorting,
} from '../../components/player-hand';
import { Button } from '../../components/ui';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import { cn } from '../../utils/cn';
import { CtcGameOverModal } from './CtcGameOverModal';
import { CtcPlayColumns } from './CtcPlayColumns';
import { cupScoreOf, cupTheCrabCardImage, cupTheCrabCardLabel } from './cardMeta';
import { hasLegalPlay, legalPlayDropIds } from './playTargets';
import './cup-the-crab.css';

type Props = {
  gameState: CupTheCrabPlayerView;
  myId: string;
  sendAction: (action: unknown) => void;
  onLeave: () => void;
  onRestart?: () => void;
};

const HAND_SIZE = 3;
const NO_DROPS = new Set<string>();

export function CupTheCrabGame({ gameState: view, myId, sendAction, onLeave, onRestart }: Props) {
  const handOrder = useHandOrder();
  const send = useCallback((action: CupTheCrabAction) => sendAction(action), [sendAction]);

  const phase = view.phase;
  const selecting = phase === 'card_selection';
  const playing = phase === 'play';
  const canSelect = selecting && view.canAct;
  const canPlay = playing && view.canAct;

  /* Picks belong to one step of one round; a new step starts clean. */
  const stepKey = `${phase}:${view.round}`;
  const [pickKey, setPickKey] = useState(stepKey);
  const [pickedIds, setPickedIds] = useState<string[]>([]);
  const [heldId, setHeldId] = useState<string | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  if (pickKey !== stepKey) {
    setPickKey(stepKey);
    setPickedIds([]);
    setHeldId(null);
    setDragId(null);
  }

  const hand = useMemo(() => (playing ? (view.roundHand ?? []) : []), [playing, view.roundHand]);
  const cupScore = cupScoreOf(view.myScorePile);
  const isDragging = dragId !== null;

  useYourTurnToast(view.canAct, phase !== 'game_over');
  const playSensors = usePlayDragSensors();
  useLockBodyScroll(isDragging);

  /* The card in play: the one being dragged, else the one tapped on the hand. */
  const activeCard = canPlay ? (hand.find((c) => c.id === (dragId ?? heldId)) ?? null) : null;
  const legalDropIds = useMemo(
    () => (activeCard ? legalPlayDropIds(view, activeCard) : NO_DROPS),
    [activeCard, view],
  );
  const anyLegalPlay = playing && hasLegalPlay(view, hand);

  const playOn = useCallback(
    (cardId: string, dropId: string) => {
      if (dropId.startsWith('ctc-empty-')) {
        send({ type: 'play_card', cardId, target: { kind: 'new_stack' } });
      } else if (dropId.startsWith('ctc-stack-')) {
        const stackId = dropId.replace(/^ctc-stack-/, '');
        send({ type: 'play_card', cardId, target: { kind: 'stack', stackId } });
      }
      setHeldId(null);
    },
    [send],
  );

  const onDragStart = useCallback((event: DragStartEvent) => {
    const id = event.active.id.toString();
    if (id.startsWith('hand-')) setDragId(id.replace(/^hand-/, ''));
  }, []);

  const onDragEnd = useCallback(
    (event: DragEndEvent) => {
      setDragId(null);
      if (!canPlay) return;
      const activeId = event.active.id.toString();
      const overId = event.over?.id?.toString();
      if (!activeId.startsWith('hand-') || !overId) return;
      playOn(activeId.replace(/^hand-/, ''), overId);
    },
    [canPlay, playOn],
  );

  const toggleReserve = (id: string) => {
    if (!canSelect) return;
    setPickedIds((prev) =>
      prev.includes(id)
        ? prev.filter((x) => x !== id)
        : prev.length >= HAND_SIZE
          ? prev
          : [...prev, id],
    );
  };

  const confirmSelection = () => {
    if (pickedIds.length !== HAND_SIZE) return;
    send({ type: 'confirm_selection', cardIds: [pickedIds[0]!, pickedIds[1]!, pickedIds[2]!] });
  };

  const nameOf = (id: string | null) => view.players.find((p) => p.id === id)?.name ?? '—';
  const waitingCount = view.players.filter((p) => !p.hasConfirmedSelection).length;

  /* ── Turn banner ── */
  let tone: TurnBannerTone = 'other';
  let turnText: string;
  if (phase === 'game_over') {
    tone = 'waiting';
    turnText = 'เกมจบแล้ว';
  } else if (selecting) {
    tone = canSelect ? 'you' : 'waiting';
    turnText = canSelect ? 'เลือกการ์ด 3 ใบ (ลับ)' : 'รอผู้เล่นคนอื่นเลือกการ์ด';
  } else if (canPlay) {
    tone = 'you';
    turnText = 'ตาของคุณ — ลงการ์ด';
  } else {
    turnText = `ตาของ ${nameOf(view.activePlayerId)}`;
  }

  /* ── Action bar ── */
  let hint: ReactNode = null;
  let buttons: ReactNode = null;
  if (canSelect) {
    hint = `แตะการ์ดเพื่อเลือก 3 ใบจาก ${view.reserve.length} ใบ — แตะอีกครั้งเพื่อคืน`;
    buttons = (
      <Button
        type="button"
        size="lg"
        disabled={pickedIds.length !== HAND_SIZE}
        onClick={confirmSelection}
      >
        ยืนยันการเลือก ({pickedIds.length}/{HAND_SIZE})
      </Button>
    );
  } else if (selecting) {
    hint = `รอผู้เล่นเลือกมือ · เหลือ ${waitingCount} คน`;
  } else if (canPlay) {
    if (!anyLegalPlay) {
      hint = 'ไม่มีทางเล่น — กดไม่ลงการ์ดเพื่อข้ามครั้งนี้';
      buttons = (
        <Button type="button" size="lg" onClick={() => send({ type: 'skip_play' })}>
          ไม่ลงการ์ด
        </Button>
      );
    } else if (activeCard) {
      hint =
        legalDropIds.size > 0
          ? `${cupTheCrabCardLabel(activeCard)} — แตะกองที่ไฮไลต์เพื่อลง`
          : `${cupTheCrabCardLabel(activeCard)} ลงไม่ได้ตอนนี้ — เลือกใบอื่น`;
    } else {
      hint = 'แตะการ์ดบนมือแล้วแตะกอง หรือกดค้างแล้วลากไปวาง';
    }
  } else if (playing) {
    hint = `รอ ${nameOf(view.activePlayerId)} ลงการ์ด`;
  }

  const byId = new Map(view.players.map((p) => [p.id, p]));

  return (
    <DndContext
      sensors={playSensors}
      collisionDetection={withHandSorting(pointerWithin)}
      onDragStart={onDragStart}
      onDragCancel={() => setDragId(null)}
      onDragEnd={onDragEnd}
    >
      <GameTable
        className={cn('ctc-page', isDragging && 'ctc-page--dragging')}
        topBar={
          <GameTopBar
            title="Cup the Crab!"
            meta={`รอบ ${view.round}/${view.maxRounds} · คะแนนถ้วย ${cupScore}`}
            turn={<TurnBanner tone={tone}>{turnText}</TurnBanner>}
            steps={
              <TurnSteps
                label="ลำดับในหนึ่งรอบ"
                current={phase === 'game_over' ? null : phase}
                steps={[
                  { id: 'card_selection', label: 'เลือกการ์ด' },
                  { id: 'play', label: 'เล่นการ์ด' },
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
            ariaLabel="ผู้เล่นและลำดับเทิร์น"
            seats={view.playerOrder.flatMap((playerId) => {
              const player = byId.get(playerId);
              if (!player) return [];
              const status = selecting
                ? player.hasConfirmedSelection
                  ? 'เลือกแล้ว'
                  : 'กำลังเลือก…'
                : playing
                  ? `เล่นแล้ว ${player.cardsPlayedThisRound}/${HAND_SIZE}`
                  : undefined;
              return [
                {
                  id: playerId,
                  name: player.name,
                  active: playing && playerId === view.activePlayerId,
                  status:
                    player.isStartPlayer && phase !== 'game_over' ? `${status} · เริ่มกอง` : status,
                  trailing: (
                    <span
                      className="ctc-pile-count"
                      title={`กองคะแนน ${player.scorePileCount} ใบ`}
                      aria-label={`กองคะแนน ${player.scorePileCount} ใบ`}
                    >
                      {player.scorePileCount}
                      <small>ใบ</small>
                    </span>
                  ),
                },
              ];
            })}
          />
        }
        actions={
          <ActionBar className="ctc-actions" hint={hint} steady>
            {buttons}
          </ActionBar>
        }
        dock={playing && hand.length > 0 ? <div className="ctc-hand-space" /> : undefined}
      >
        <div className="ctc-stage">
          {view.lastEvent ? (
            <p className="ctc-event" role="status">
              {view.lastEvent}
            </p>
          ) : null}

          <CtcPlayColumns
            gameState={view}
            legalDropIds={legalDropIds}
            isDragging={isDragging}
            onPick={canPlay && heldId ? (dropId) => playOn(heldId, dropId) : undefined}
          />

          {selecting ? (
            <section className="ctc-reserve" aria-label="การ์ดสำรอง">
              <h2 className="ctc-heading">
                {canSelect
                  ? `เลือกมือรอบนี้ (${pickedIds.length}/${HAND_SIZE})`
                  : 'การ์ดสำรองของคุณ'}
              </h2>
              <div className="ctc-reserve__grid">
                {view.reserve.map((card) => {
                  const picked = pickedIds.includes(card.id);
                  return (
                    <button
                      key={card.id}
                      type="button"
                      className="ctc-reserve__card"
                      aria-pressed={picked}
                      aria-label={cupTheCrabCardLabel(card)}
                      disabled={!canSelect || (!picked && pickedIds.length >= HAND_SIZE)}
                      onClick={() => toggleReserve(card.id)}
                    >
                      <img src={cupTheCrabCardImage(card)} alt="" draggable={false} />
                    </button>
                  );
                })}
              </div>
            </section>
          ) : null}

          {view.myScorePile.length > 0 ? (
            <section className="ctc-mine" aria-label="กองคะแนนของคุณ">
              <h2 className="ctc-heading">
                กองคะแนนของคุณ <strong>{cupScore} แต้ม</strong>
              </h2>
              <div className="ctc-mine__cards">
                {view.myScorePile.map((card) => (
                  <img
                    key={card.id}
                    src={cupTheCrabCardImage(card)}
                    alt={cupTheCrabCardLabel(card)}
                    title={cupTheCrabCardLabel(card)}
                    draggable={false}
                  />
                ))}
              </div>
            </section>
          ) : null}
        </div>
      </GameTable>

      {playing && hand.length > 0 ? (
        <PlayerHand
          {...handOrder}
          cards={hand}
          getCardId={(c: CupTheCrabCard) => c.id}
          dockPeek
          dragMode={canPlay ? 'play' : 'none'}
          selectedIds={canPlay && heldId ? [heldId] : []}
          onSelectToggle={
            canPlay ? (id) => setHeldId((prev) => (prev === id ? null : id)) : undefined
          }
          getPreview={(c) => ({
            src: cupTheCrabCardImage(c),
            alt: cupTheCrabCardLabel(c),
            caption: cupTheCrabCardLabel(c),
          })}
          renderCard={({ card }) => (
            <img
              src={cupTheCrabCardImage(card)}
              alt={cupTheCrabCardLabel(card)}
              className="ctc-hand-card"
              draggable={false}
            />
          )}
          aria-label={`มือรอบนี้ (${hand.length} ใบ)`}
        />
      ) : null}

      <DragOverlay dropAnimation={null}>
        {isDragging && activeCard ? (
          <img src={cupTheCrabCardImage(activeCard)} alt="" className="player-hand-drag-overlay" />
        ) : null}
      </DragOverlay>

      {phase === 'game_over' ? (
        <CtcGameOverModal gameState={view} myId={myId} onLeave={onLeave} onRestart={onRestart} />
      ) : null}
    </DndContext>
  );
}
