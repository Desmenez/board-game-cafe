import {
  DndContext,
  DragOverlay,
  pointerWithin,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { Heart, Info, Shield } from 'lucide-react';
import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import type { LoveLetterAction, LoveLetterCard, LoveLetterPlayerView } from 'shared';
import { loveLetterEditionLabel } from 'shared';
import {
  ActionBar,
  GameTable,
  GameTopBar,
  SeatList,
  TurnBanner,
  type TurnBannerTone,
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
import { LoveLetterCardFace } from './components/LoveLetterCardFace';
import { LoveLetterGameOver, LoveLetterRoundSummary } from './components/LoveLetterEndings';
import { LoveLetterGuideModal } from './components/LoveLetterGuideModal';
import { LL_PLAY_DROP_ID } from './components/LoveLetterPlayDropzone';
import { LoveLetterPrompt } from './components/LoveLetterPrompt';
import { LoveLetterTable } from './components/LoveLetterTable';
import {
  ROLE_EFFECT_HINT,
  loveLetterCardImage,
  loveLetterPlayOpensChoice,
  roleLabel,
} from './lib/cardMeta';
import './love-letter.css';

type Props = {
  gameState: LoveLetterPlayerView;
  myId: string;
  sendAction: (action: unknown) => void;
  onLeave: () => void;
  onRestart?: () => void;
};

const HAND_PREFIX = 'hand';
const NO_IDS = new Set<string>();

export function LoveLetterGame({ gameState: view, myId, sendAction, onLeave, onRestart }: Props) {
  const handOrder = useHandOrder();
  const drawPileRef = useRef<HTMLDivElement>(null);
  const playSensors = usePlayDragSensors();
  const send = useCallback((action: LoveLetterAction) => sendAction(action), [sendAction]);

  const [guideOpen, setGuideOpen] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const [heldId, setHeldId] = useState<string | null>(null);

  const playing = view.phase === 'playing';
  const isGameOver = view.phase === 'game_over';
  const isRoundEnd = view.phase === 'round_end';
  const isMyTurn = view.currentPlayerId === myId;
  const pending = playing ? view.pendingAction : null;
  const mine = pending != null && pending.actorId === myId;
  const canChoose = mine && pending.mode === 'choose_discard';

  /* A held card belongs to one step of one turn. */
  const stepKey = `${view.roundNo}:${view.currentPlayerId}:${pending?.mode ?? view.phase}`;
  const [heldKey, setHeldKey] = useState(stepKey);
  if (heldKey !== stepKey) {
    setHeldKey(stepKey);
    setHeldId(null);
    setDragId(null);
  }

  const legalIds = useMemo(
    () => (mine && pending.mode === 'choose_discard' ? new Set(pending.legalCardIds) : NO_IDS),
    [mine, pending],
  );
  const handIds = useMemo(() => view.myHand.map((c) => c.id), [view.myHand]);
  const newlyDrawn = useNewlyDrawnCardIds(handIds);

  const heldCard = canChoose ? (view.myHand.find((c) => c.id === heldId) ?? null) : null;
  const dragCard = dragId ? (view.myHand.find((c) => c.id === dragId) ?? null) : null;
  const isDragging = dragId !== null;
  useLockBodyScroll(isDragging);
  useYourTurnToast(isMyTurn && playing);

  const playCard = useCallback(
    (cardId: string) => {
      if (!canChoose || !legalIds.has(cardId)) return;
      setHeldId(null);
      send({ type: 'choose_discard', cardId });
    },
    [canChoose, legalIds, send],
  );

  const onDragStart = useCallback(
    (event: DragStartEvent) => {
      const id = event.active.id.toString();
      if (!canChoose || !id.startsWith(`${HAND_PREFIX}-`)) return;
      const cardId = id.slice(HAND_PREFIX.length + 1);
      if (legalIds.has(cardId)) setDragId(cardId);
    },
    [canChoose, legalIds],
  );

  const onDragEnd = useCallback(
    (event: DragEndEvent) => {
      const cardId = dragId;
      setDragId(null);
      if (!cardId || !canChoose) return;
      if (event.over?.id?.toString() !== LL_PLAY_DROP_ID) return;
      const card = view.myHand.find((c) => c.id === cardId);
      if (!card) return;
      /* A card that asks for a target can still be cancelled; the rest wait for the button. */
      if (loveLetterPlayOpensChoice(card, view.players, myId)) playCard(cardId);
      else setHeldId(cardId);
    },
    [dragId, canChoose, view.myHand, view.players, myId, playCard],
  );

  const nameOf = (id: string) => view.players.find((p) => p.id === id)?.name ?? 'ผู้เล่น';
  const actor = pending ? nameOf(pending.actorId) : '';

  /* ── Turn banner ── */
  let tone: TurnBannerTone = 'other';
  let turnText: string;
  if (isGameOver) {
    tone = 'waiting';
    turnText = 'เกมจบแล้ว';
  } else if (isRoundEnd) {
    tone = 'waiting';
    turnText = `จบรอบ ${view.roundNo}`;
  } else if (!pending) {
    turnText = `ตาของ ${nameOf(view.currentPlayerId)}`;
  } else if (mine) {
    tone = 'you';
    turnText =
      pending.mode === 'choose_discard'
        ? 'ตาของคุณ — เล่นการ์ด 1 ใบ'
        : pending.mode === 'target_player'
          ? `${roleLabel(pending.effectRole)} — เลือกเป้าหมาย`
          : pending.mode === 'guard_guess'
            ? `ทายการ์ดของ ${pending.targetName}`
            : `ดูการ์ดของ ${pending.targetName}`;
  } else {
    turnText =
      pending.mode === 'choose_discard'
        ? `ตาของ ${actor}`
        : pending.mode === 'target_player'
          ? `${actor} เล่น ${roleLabel(pending.effectRole)}`
          : pending.mode === 'guard_guess'
            ? `${actor} เล่น Guard`
            : `${actor} เล่น Priest`;
  }

  /* ── Action bar ── */
  const cancel = (
    <Button
      type="button"
      variant="secondary"
      size="lg"
      onClick={() => send({ type: 'cancel_play' })}
    >
      ยกเลิก
    </Button>
  );
  let hint: ReactNode = null;
  let buttons: ReactNode = null;
  if (!playing) {
    hint = null;
  } else if (!pending || !mine) {
    hint = view.myHand.length > 0 ? 'รอตาคุณ…' : 'คุณออกจากรอบนี้แล้ว — รอรอบถัดไป';
  } else if (pending.mode === 'choose_discard') {
    hint = heldCard
      ? ROLE_EFFECT_HINT[heldCard.role]
      : 'แตะการ์ดบนมือเพื่อเลือก · หรือกดค้างแล้วลากไปโซนเล่น';
    buttons = (
      <Button
        type="button"
        size="lg"
        variant={heldCard?.role === 'princess' ? 'danger' : 'primary'}
        disabled={!heldCard}
        onClick={() => heldCard && playCard(heldCard.id)}
      >
        {heldCard ? `เล่น ${roleLabel(heldCard.role)}` : 'เลือกการ์ดก่อน'}
      </Button>
    );
  } else if (pending.mode === 'target_player') {
    hint = ROLE_EFFECT_HINT[pending.effectRole];
    buttons = cancel;
  } else if (pending.mode === 'guard_guess') {
    hint = `ทายว่า ${pending.targetName} ถือการ์ดเลขอะไร (ห้ามทาย 1)`;
    buttons = cancel;
  } else {
    hint = 'ความลับ — อย่าเปิดเผย';
    buttons = (
      <Button type="button" size="lg" onClick={() => send({ type: 'ack_peek' })}>
        ตกลง
      </Button>
    );
  }

  const showPrompt = pending != null && pending.mode !== 'choose_discard';
  const hasHand = view.myHand.length > 0 && !isGameOver;

  return (
    <DndContext
      sensors={playSensors}
      collisionDetection={withHandSorting(pointerWithin)}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragCancel={() => setDragId(null)}
    >
      <GameTable
        className={cn('ll-page', isDragging && 'll-page--dragging')}
        topBar={
          <GameTopBar
            title="Love Letter"
            meta={`${loveLetterEditionLabel(view.edition)} · รอบ ${view.roundNo} · ชนะที่ ${view.tokensToWin} โทเคน`}
            turn={<TurnBanner tone={tone}>{turnText}</TurnBanner>}
            actions={
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="ll-guide-btn"
                aria-label="แสดงข้อมูล"
                title="แสดงข้อมูล"
                onClick={() => setGuideOpen(true)}
              >
                <Info size={16} aria-hidden />
                <span>ข้อมูล</span>
              </Button>
            }
            onLeave={onLeave}
            onRestart={onRestart}
          />
        }
        seats={
          <SeatList
            myId={myId}
            ariaLabel="สถานะผู้เล่น Love Letter"
            seats={view.players.map((p) => {
              const out = !p.inRound;
              return {
                id: p.id,
                name: p.name,
                active: playing && p.isCurrent,
                muted: out,
                mutedLabel: out ? 'ออกจากรอบ' : undefined,
                status: out
                  ? undefined
                  : `มือ ${p.handCount} ใบ${p.handmaidProtected ? ' · คุ้มครอง' : ''}`,
                trailing: (
                  <span className="ll-seat">
                    {p.handmaidProtected ? (
                      <Shield size={14} className="ll-seat__shield" aria-label="คุ้มครอง" />
                    ) : null}
                    <span
                      className="ll-tokens"
                      title="โทเคนความรัก (Affection) — สะสมจนครบเพื่อชนะเกม"
                      aria-label={`โทเคน ${p.affectionTokens} จาก ${view.tokensToWin}`}
                    >
                      <Heart
                        size={12}
                        strokeWidth={2.25}
                        className={cn(p.affectionTokens > 0 && 'fill-current')}
                        aria-hidden
                      />
                      {p.affectionTokens}/{view.tokensToWin}
                    </span>
                  </span>
                ),
              };
            })}
          />
        }
        actions={
          <ActionBar className="ll-actions" hint={hint} steady>
            {buttons}
          </ActionBar>
        }
        dock={hasHand ? <div className="ll-hand-space" /> : undefined}
      >
        <div className="ll-stage">
          {view.lastEvent ? (
            <p className="ll-event" role="status">
              {view.lastEvent}
            </p>
          ) : null}

          {showPrompt ? (
            <LoveLetterPrompt pending={pending} players={view.players} myId={myId} send={send} />
          ) : null}

          <LoveLetterTable
            ref={drawPileRef}
            view={view}
            myId={myId}
            playActive={canChoose}
            isDragging={isDragging}
            hidePiles={showPrompt}
            heldCard={heldCard}
          />
        </div>
      </GameTable>

      {hasHand ? (
        <PlayerHand
          {...handOrder}
          cards={view.myHand}
          getCardId={(c: LoveLetterCard) => c.id}
          dragMode={canChoose ? 'play' : 'none'}
          dockPeek
          draggableIdPrefix={HAND_PREFIX}
          selectedIds={heldCard ? [heldCard.id] : []}
          onSelectToggle={
            canChoose
              ? (id) => setHeldId((prev) => (prev === id || !legalIds.has(id) ? null : id))
              : undefined
          }
          disabledCardIds={
            canChoose ? view.myHand.filter((c) => !legalIds.has(c.id)).map((c) => c.id) : handIds
          }
          renderCard={({ card }) => <LoveLetterCardFace card={card} size="hand" />}
          getPreview={(card) => ({
            src: loveLetterCardImage(card),
            alt: roleLabel(card.role),
            caption: roleLabel(card.role),
          })}
          drawAnimation={{ newlyDrawnIds: newlyDrawn, drawFromRef: drawPileRef }}
          aria-label="มือของคุณ"
        />
      ) : null}

      <DragOverlay dropAnimation={null}>
        {dragCard ? (
          <div className="ll-drag-overlay">
            <LoveLetterCardFace card={dragCard} size="hand" />
          </div>
        ) : null}
      </DragOverlay>

      <LoveLetterGuideModal open={guideOpen} onOpenChange={setGuideOpen} />

      {isRoundEnd && view.lastRoundSummary ? (
        <LoveLetterRoundSummary
          summary={view.lastRoundSummary}
          players={view.players}
          tokensToWin={view.tokensToWin}
          myId={myId}
          onContinue={() => send({ type: 'ack_round_summary' })}
        />
      ) : null}

      {isGameOver && view.gameResult ? (
        <LoveLetterGameOver view={view} myId={myId} onLeave={onLeave} onRestart={onRestart} />
      ) : null}
    </DndContext>
  );
}
