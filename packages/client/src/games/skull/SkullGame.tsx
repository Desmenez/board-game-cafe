import {
  DndContext,
  DragOverlay,
  pointerWithin,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { Star } from 'lucide-react';
import { useCallback, useState, type ReactNode } from 'react';
import {
  SKULL_WINS_TO_VICTORY,
  skullColorLabelTh,
  type SkullAction,
  type SkullPlayerView,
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
  usePlayDragSensors,
  withHandSorting,
} from '../../components/player-hand';
import { Button } from '../../components/ui';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import { cn } from '../../utils/cn';
import { skullDiscLabelTh, skullHandDiscUrl } from './art';
import { SkullDiscardDialog } from './components/SkullDiscardDialog';
import { SkullGameOver } from './components/SkullGameOver';
import { SKULL_PLACE_DROP_ID, SkullTable } from './components/SkullTable';
import './skull.css';

const HAND_PREFIX = 'skull-hand';

type Props = {
  gameState: SkullPlayerView;
  myId: string;
  sendAction: (action: unknown) => void;
  onLeave: () => void;
  onRestart?: () => void;
};

export function SkullGame({ gameState: view, myId, sendAction, onLeave, onRestart }: Props) {
  const send = useCallback((a: SkullAction) => sendAction(a), [sendAction]);
  const handOrder = useHandOrder();
  const playSensors = usePlayDragSensors();
  const { you, phase } = view;
  const hand = you.hand;

  useYourTurnToast(you.canAct && phase !== 'game_over' && phase !== 'round_result');

  const [heldId, setHeldId] = useState<string | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const isDragging = dragId !== null;
  useLockBodyScroll(isDragging);

  const placing = phase === 'opening_place' || phase === 'decision';
  const canPlace = you.canAct && placing && you.legalPlaceDiscIds.length > 0;
  const mustBid = phase === 'decision' && you.canAct && you.legalPlaceDiscIds.length === 0;
  const heldDisc =
    canPlace && heldId && you.legalPlaceDiscIds.includes(heldId)
      ? (hand.find((d) => d.id === heldId) ?? null)
      : null;
  const dragDisc = dragId ? (hand.find((d) => d.id === dragId) ?? null) : null;

  /* The bid being dialled belongs to one bidding step. */
  const bidOpen = phase === 'decision' && you.canAct;
  const bidRaise = phase === 'bidding';
  const canBid =
    (bidOpen || (bidRaise && you.canAct)) && you.minBid >= 1 && you.maxBid >= you.minBid;
  const bidKey = `${view.round}:${phase}:${you.minBid}:${you.maxBid}:${you.canAct}`;
  const [bidStep, setBidStep] = useState(bidKey);
  const [bidRaw, setBidRaw] = useState(you.minBid);
  if (bidStep !== bidKey) {
    setBidStep(bidKey);
    setBidRaw(you.minBid);
  }
  const bid = canBid ? Math.min(Math.max(bidRaw, you.minBid), you.maxBid) : view.currentBid;

  const placeDisc = useCallback(
    (discId: string) => {
      if (!you.legalPlaceDiscIds.includes(discId)) return;
      if (phase === 'opening_place') send({ type: 'place_opening', discId });
      else if (phase === 'decision') send({ type: 'place_disc', discId });
      else return;
      setHeldId(null);
    },
    [phase, send, you.legalPlaceDiscIds],
  );

  const onDragStart = useCallback(
    (event: DragStartEvent) => {
      if (!canPlace) return;
      const id = event.active.id.toString();
      if (!id.startsWith(`${HAND_PREFIX}-`)) return;
      const discId = id.slice(HAND_PREFIX.length + 1);
      if (!you.legalPlaceDiscIds.includes(discId)) return;
      setDragId(discId);
      setHeldId(discId);
    },
    [canPlace, you.legalPlaceDiscIds],
  );

  const onDragEnd = useCallback(
    (event: DragEndEvent) => {
      const discId = dragId;
      setDragId(null);
      if (!discId || !canPlace) return;
      if (event.over?.id?.toString() === SKULL_PLACE_DROP_ID) placeDisc(discId);
    },
    [canPlace, dragId, placeDisc],
  );

  const nameOf = (id: string | null) => view.seats.find((s) => s.id === id)?.name ?? '…';
  const activeName = nameOf(view.activePlayerId);
  const myTurn = view.activePlayerId === myId;

  /* ── Turn banner ── */
  let tone: TurnBannerTone = 'other';
  let turnText: string;
  if (phase === 'game_over') {
    tone = 'waiting';
    turnText = 'เกมจบแล้ว';
  } else if (phase === 'round_result') {
    tone = 'waiting';
    turnText = `จบรอบ ${view.round}`;
  } else if (phase === 'opening_place') {
    tone = you.canAct ? 'you' : 'waiting';
    turnText = you.canAct ? 'วางดิสก์แรกของคุณ' : 'รอผู้เล่นคนอื่นวางดิสก์แรก';
  } else if (phase === 'decision') {
    tone = you.canAct ? 'you' : 'other';
    turnText = you.canAct
      ? mustBid
        ? 'ตาของคุณ — ต้องเปิดบิด'
        : 'ตาของคุณ — วางหรือบิด'
      : `ตาของ ${activeName}`;
  } else if (phase === 'bidding') {
    tone = you.canAct ? 'you' : 'other';
    turnText = you.canAct
      ? `ตาของคุณ — บิด ${view.currentBid} อยู่`
      : `ตาของ ${activeName} — บิด ${view.currentBid}`;
  } else if (phase === 'challenge') {
    tone = you.canAct ? 'you' : 'other';
    turnText = you.canAct
      ? `พลิกดิสก์ ${view.flippedCount}/${view.currentBid}`
      : `${nameOf(view.challengerId)} กำลังพลิก ${view.flippedCount}/${view.currentBid}`;
  } else if (phase === 'choose_first_player') {
    tone = you.canAct ? 'you' : 'waiting';
    turnText = 'เลือกผู้เริ่มรอบถัดไป';
  } else {
    tone = 'waiting';
    turnText = 'เจอ Skull!';
  }

  /* ── Action bar ── */
  const stepper = (enabled: boolean) => (
    <div className="skull-bid" role="group" aria-label="จำนวนบิด">
      <Button
        type="button"
        variant="secondary"
        disabled={!enabled || bid <= you.minBid}
        onClick={() => setBidRaw(bid - 1)}
        aria-label="ลดจำนวนบิด"
      >
        −
      </Button>
      <span className="skull-bid__value" aria-live="polite">
        {bid}
      </span>
      <Button
        type="button"
        variant="secondary"
        disabled={!enabled || bid >= you.maxBid}
        onClick={() => setBidRaw(bid + 1)}
        aria-label="เพิ่มจำนวนบิด"
      >
        +
      </Button>
    </div>
  );
  const placeButton = (
    <Button
      type="button"
      size="lg"
      disabled={!heldDisc}
      onClick={() => heldDisc && placeDisc(heldDisc.id)}
    >
      {heldDisc ? `วาง${skullDiscLabelTh(heldDisc)}` : 'วางดิสก์ที่เลือก'}
    </Button>
  );

  let hint: ReactNode = view.lastEvent || null;
  let tray: ReactNode = null;
  let buttons: ReactNode = null;
  if (phase === 'opening_place') {
    if (you.canAct) {
      hint =
        view.firstPlayerId === myId
          ? 'คุณเป็นผู้เริ่ม — วางทีหลังสุด · ลากจากมือหรือกดปุ่ม'
          : 'ลากดิสก์จากมือมาวาง · หรือเลือกแล้วกดปุ่ม';
      buttons = placeButton;
    }
  } else if (bidOpen) {
    hint = mustBid ? 'มือว่าง — ต้องเปิดบิด' : 'ลากจากมือมาวาง · หรือเลือกแล้วกดปุ่ม · หรือเปิดบิด';
    tray = stepper(canBid);
    buttons = (
      <>
        <Button
          type="button"
          size="lg"
          variant={mustBid ? 'primary' : 'secondary'}
          disabled={!canBid}
          onClick={() => send({ type: 'open_bid', amount: bid })}
        >
          เปิดบิด {bid}
        </Button>
        {mustBid ? null : placeButton}
      </>
    );
  } else if (bidRaise) {
    hint = you.canAct
      ? `บิดสูงสุด ${view.currentBid} โดย ${nameOf(view.challengerId)} — ยกระดับหรือผ่าน`
      : myTurn
        ? view.lastEvent
        : `บิดสูงสุด ${view.currentBid} โดย ${nameOf(view.challengerId)} · รอ ${activeName} ยกระดับหรือผ่าน…`;
    tray = stepper(canBid);
    buttons = (
      <>
        <Button
          type="button"
          size="lg"
          variant="secondary"
          disabled={!you.canAct}
          onClick={() => send({ type: 'pass' })}
        >
          ผ่าน
        </Button>
        <Button
          type="button"
          size="lg"
          disabled={!canBid}
          onClick={() => send({ type: 'outbid', amount: bid })}
        >
          บิด {bid}
        </Button>
      </>
    );
  } else if (phase === 'challenge') {
    if (you.canAct) {
      hint = `พลิกครบ ${view.currentBid} ดอก · ตอนนี้ ${view.flippedCount} — คลิกเสื่อที่ไฮไลต์`;
    }
  } else if (phase === 'choose_first_player') {
    hint = you.canAct
      ? 'คุณถูกคัดออก — เลือกผู้เล่นที่เหลือคนหนึ่ง'
      : 'รอ Challenger ที่ถูกคัดออกเลือกผู้เริ่ม…';
  } else if (phase === 'round_result') {
    if (you.canAct) {
      buttons = (
        <Button type="button" size="lg" onClick={() => send({ type: 'ack_round' })}>
          ไปรอบถัดไป
        </Button>
      );
    } else {
      hint = `${view.lastEvent} · รอผู้เล่นอื่นไปรอบถัดไป…`;
    }
  }

  const showHand =
    hand.length > 0 &&
    (placing || phase === 'bidding' || phase === 'challenge') &&
    !view.seats.find((s) => s.id === myId)?.eliminated;

  const firstPlayerChoices =
    phase === 'choose_first_player' && you.canAct
      ? view.seats.filter((s) => you.legalFirstPlayerIds.includes(s.id))
      : [];

  return (
    <DndContext
      sensors={playSensors}
      collisionDetection={withHandSorting(pointerWithin)}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragCancel={() => setDragId(null)}
    >
      <GameTable
        className={cn('skull-page', isDragging && 'skull-page--dragging')}
        topBar={
          <GameTopBar
            title="Skull"
            meta={`รอบ ${view.round} · บนโต๊ะ ${view.discsInPlay} ใบ`}
            turn={<TurnBanner tone={tone}>{turnText}</TurnBanner>}
            steps={
              <TurnSteps
                label="ลำดับในหนึ่งรอบ"
                current={
                  placing
                    ? 'place'
                    : phase === 'bidding'
                      ? 'bidding'
                      : phase === 'challenge'
                        ? 'challenge'
                        : null
                }
                steps={[
                  { id: 'place', label: 'วางดิสก์' },
                  { id: 'bidding', label: 'บิด' },
                  { id: 'challenge', label: 'เปิดดิสก์' },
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
            ariaLabel="สถานะผู้เล่น Skull"
            seats={view.seats.map((s) => {
              const tags: string[] = [];
              if (!s.eliminated) {
                if (s.id === view.firstPlayerId) tags.push('เริ่ม');
                if (s.id === view.challengerId)
                  tags.push(phase === 'bidding' ? 'บิดสูงสุด' : 'Challenger');
                if (s.passed) tags.push('ผ่าน');
                if (s.hasLastChance) tags.push('LC');
              }
              return {
                id: s.id,
                name: s.name,
                active: s.id === view.activePlayerId && !s.eliminated,
                muted: s.eliminated,
                mutedLabel: s.eliminated ? 'คัดออก' : undefined,
                status: s.eliminated
                  ? undefined
                  : [`กอง ${s.stack.length} · มือ ${s.handCount}`, ...tags].join(' · '),
                trailing: (
                  <span className="skull-seat">
                    <span
                      className="skull-swatch"
                      data-color={s.color}
                      title={`สี${skullColorLabelTh(s.color)}`}
                      aria-hidden
                    />
                    <span
                      className="skull-seat__wins"
                      aria-label={`ชนะ ${s.wins} จาก ${SKULL_WINS_TO_VICTORY}`}
                    >
                      <Star size={12} className={cn(s.wins > 0 && 'fill-current')} aria-hidden />
                      {s.wins}/{SKULL_WINS_TO_VICTORY}
                    </span>
                  </span>
                ),
              };
            })}
          />
        }
        actions={
          <ActionBar className="skull-actions" hint={hint} tray={tray} steady>
            {buttons}
          </ActionBar>
        }
        dock={showHand ? <div className="skull-hand-space" /> : undefined}
      >
        <div className="skull-stage">
          {firstPlayerChoices.length > 0 ? (
            <div className="skull-prompt">
              <h2 className="skull-prompt__title">เลือกผู้เริ่มรอบถัดไป</h2>
              <div className="skull-prompt__picks">
                {firstPlayerChoices.map((seat) => (
                  <Button
                    key={seat.id}
                    type="button"
                    variant="secondary"
                    onClick={() => send({ type: 'choose_first_player', playerId: seat.id })}
                  >
                    {seat.name}
                  </Button>
                ))}
              </div>
            </div>
          ) : null}

          <SkullTable
            seats={view.seats}
            myId={myId}
            activePlayerId={view.activePlayerId}
            challengerId={view.challengerId}
            legalFlipOwnerIds={you.legalFlipOwnerIds}
            canPlace={canPlace}
            isDragging={isDragging}
            onFlipOwner={(ownerId) => send({ type: 'flip', ownerId })}
          />
        </div>
      </GameTable>

      {showHand ? (
        <PlayerHand
          {...handOrder}
          cards={hand}
          layout="flat"
          getCardId={(c) => c.id}
          dragMode={canPlace ? 'play' : 'none'}
          dockPeek
          draggableIdPrefix={HAND_PREFIX}
          selectedIds={heldDisc ? [heldDisc.id] : []}
          disabledCardIds={
            canPlace
              ? hand.filter((d) => !you.legalPlaceDiscIds.includes(d.id)).map((d) => d.id)
              : undefined
          }
          onSelectToggle={
            canPlace
              ? (id) =>
                  setHeldId((prev) =>
                    prev === id || !you.legalPlaceDiscIds.includes(id) ? null : id,
                  )
              : undefined
          }
          getPreview={(card) => ({
            src: skullHandDiscUrl(card),
            alt: skullDiscLabelTh(card),
            caption: skullDiscLabelTh(card),
          })}
          renderCard={({ card }) => (
            <img
              src={skullHandDiscUrl(card)}
              alt={skullDiscLabelTh(card)}
              className="skull-hand-disc"
              loading="lazy"
            />
          )}
          aria-label={`มือของคุณ (${hand.length} ใบ)`}
          className="skull-hand"
        />
      ) : null}

      <DragOverlay dropAnimation={null}>
        {dragDisc ? (
          <img src={skullHandDiscUrl(dragDisc)} alt="" className="skull-drag-overlay" />
        ) : null}
      </DragOverlay>

      {phase === 'choose_discard' || phase === 'discard_reveal' ? (
        <SkullDiscardDialog
          view={view}
          myId={myId}
          onConfirmRandom={() => send({ type: 'confirm_random_discard' })}
          onChooseDiscard={(discId) => send({ type: 'choose_discard', discId })}
          onAckReveal={() => send({ type: 'ack_round' })}
        />
      ) : null}

      {phase === 'game_over' ? (
        <SkullGameOver view={view} myId={myId} onLeave={onLeave} onRestart={onRestart} />
      ) : null}
    </DndContext>
  );
}
