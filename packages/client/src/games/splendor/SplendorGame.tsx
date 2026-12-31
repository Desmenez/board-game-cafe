import { useSplendorFlights } from './splendorFlights';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import {
  DndContext,
  DragOverlay,
  pointerWithin,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import type {
  SplendorAction,
  SplendorCardView,
  SplendorGem,
  SplendorGems,
  SplendorPlayerView,
} from 'shared';
import { GameTable, GameTopBar, Notice, TurnBanner } from '../../components/game-kit';
import { GameOverModal } from '../../components/game-shell';
import { useLockBodyScroll, usePlayDragSensors } from '../../components/player-hand';
import { cn } from '../../utils/cn';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import {
  SplendorCardActionToast,
  SplendorGemTakeToast,
  SplendorNobleVisitToast,
} from './components/SplendorActionToast';
import { SplendorBoard } from './components/SplendorBoard';
import { SplendorCardModal } from './components/SplendorCardModal';
import { SplendorChip } from './components/SplendorChip';
import { SplendorDeckModal } from './components/SplendorDeckModal';
import { SplendorGameOverBody } from './components/SplendorGameOverBody';
import { SplendorHandDock } from './components/SplendorHandDock';
import { SplendorNoblePick } from './components/SplendorNoblePick';
import { SplendorSeats } from './components/SplendorSeats';
import { SplendorTurnActions } from './components/SplendorTurnActions';
import {
  SPLENDOR_BANK_DROP_ID,
  SPLENDOR_BANK_DRAG_PREFIX,
  SPLENDOR_DRAFT_DRAG_PREFIX,
  SPLENDOR_PLAYER_DROP_ID,
  SPLENDOR_PLAYER_DRAG_PREFIX,
  applyBankGemToTakeDraft,
  applyPlayerTokenReturn,
  parseBankDragId,
  parseDraftDragId,
  parsePlayerDragId,
  removePlayerTokenReturn,
  takeGemsActionFromDraft,
  validateTakeGemsConfirm,
} from './splendorDragUtils';
import {
  buildReserveDockSlots,
  emptyGems,
  reservedCount,
  sumGems,
  totalHeld,
} from './splendorUtils';
import './splendor.css';

type Props = {
  gameState: SplendorPlayerView;
  myId: string;
  sendAction: (action: unknown) => void;
  onLeave: () => void;
  onRestart?: () => void;
};

type TablePick = { level: 1 | 2 | 3; slot: number; card: SplendorCardView };

type DragKind = { source: 'bank' | 'player' | 'draft'; gem: SplendorGem | 'gold' } | null;

const GAME_OVER_TITLE_ID = 'splendor-game-over-title';

export function SplendorGame({ gameState, myId, sendAction, onLeave, onRestart }: Props) {
  const [takeDraft, setTakeDraft] = useState<SplendorGem[]>([]);
  const [tablePick, setTablePick] = useState<TablePick | null>(null);
  const [deckPick, setDeckPick] = useState<1 | 2 | 3 | null>(null);
  const [selectedReservedId, setSelectedReservedId] = useState<string | null>(null);
  const [returnDraft, setReturnDraft] = useState<SplendorGems & { gold: number }>({
    ...emptyGems(),
    gold: 0,
  });
  const [dragMessage, setDragMessage] = useState<string | null>(null);
  const [activeDrag, setActiveDrag] = useState<DragKind>(null);
  const prevGemTakeNoticeSeq = useRef(gameState.gemTakeNoticeSeq);
  const prevCardActionNoticeSeq = useRef(gameState.cardActionNoticeSeq);
  const prevNobleVisitNoticeSeq = useRef(gameState.nobleVisitNoticeSeq);

  const playSensors = usePlayDragSensors();
  const isDragging = activeDrag !== null;
  useLockBodyScroll(isDragging);

  const me = useMemo(() => gameState.players.find((p) => p.id === myId), [gameState.players, myId]);

  const isMyTurn =
    gameState.currentPlayerId === myId &&
    (gameState.phase === 'playing' || gameState.phase === 'return_tokens');

  const canActPlaying = gameState.phase === 'playing' && isMyTurn;
  const canActReturn = gameState.phase === 'return_tokens' && gameState.currentPlayerId === myId;

  const canPickNoble =
    gameState.phase === 'noble_pick' &&
    Boolean(gameState.noblePickOptions?.length) &&
    gameState.currentPlayerId === myId;

  const send = useCallback((a: SplendorAction) => sendAction(a), [sendAction]);

  useSplendorFlights(gameState, myId);

  const reservedFilled = me ? reservedCount(me.reservedSlots) : 0;
  const canReserve = canActPlaying && reservedFilled < 3;

  const excess = me ? Math.max(0, totalHeld(me.gems, me.gold) - 10) : 0;

  useEffect(() => {
    if (!isMyTurn) setTakeDraft([]);
  }, [isMyTurn]);

  useEffect(() => {
    if (gameState.phase !== 'return_tokens') {
      setReturnDraft({ ...emptyGems(), gold: 0 });
    }
  }, [gameState.phase]);

  useEffect(() => {
    if (!dragMessage) return;
    const t = setTimeout(() => setDragMessage(null), 3500);
    return () => clearTimeout(t);
  }, [dragMessage]);

  useEffect(() => {
    if (gameState.gemTakeNoticeSeq === prevGemTakeNoticeSeq.current) return;
    prevGemTakeNoticeSeq.current = gameState.gemTakeNoticeSeq;
    if (!gameState.gemTakeNotice) return;
    const notice = gameState.gemTakeNotice;
    toast.custom(
      (toastState) => <SplendorGemTakeToast notice={notice} visible={toastState.visible} />,
      {
        id: `splendor-gem-take-${gameState.gemTakeNoticeSeq}`,
        duration: 2600,
        position: 'top-right',
      },
    );
  }, [gameState.gemTakeNotice, gameState.gemTakeNoticeSeq]);

  useEffect(() => {
    if (gameState.cardActionNoticeSeq === prevCardActionNoticeSeq.current) return;
    prevCardActionNoticeSeq.current = gameState.cardActionNoticeSeq;
    if (!gameState.cardActionNotice) return;
    const notice = gameState.cardActionNotice;
    toast.custom(
      (toastState) => <SplendorCardActionToast notice={notice} visible={toastState.visible} />,
      {
        id: `splendor-card-action-${gameState.cardActionNoticeSeq}`,
        duration: 2600,
        position: 'top-right',
      },
    );
  }, [gameState.cardActionNotice, gameState.cardActionNoticeSeq]);

  useEffect(() => {
    if (gameState.nobleVisitNoticeSeq === prevNobleVisitNoticeSeq.current) return;
    prevNobleVisitNoticeSeq.current = gameState.nobleVisitNoticeSeq;
    if (!gameState.nobleVisitNotice) return;
    const notice = gameState.nobleVisitNotice;
    toast.custom(
      (toastState) => <SplendorNobleVisitToast notice={notice} visible={toastState.visible} />,
      {
        id: `splendor-noble-visit-${gameState.nobleVisitNoticeSeq}`,
        duration: 2600,
        position: 'top-right',
      },
    );
  }, [gameState.nobleVisitNotice, gameState.nobleVisitNoticeSeq]);

  const handleBankGem = useCallback(
    (gem: SplendorGem) => {
      if (!canActPlaying) return;
      const result = applyBankGemToTakeDraft(takeDraft, gem, gameState.bankGems);
      if (!result.ok) {
        setDragMessage(result.message);
        return;
      }
      setTakeDraft(result.draft);
      setDragMessage(null);
    },
    [canActPlaying, gameState.bankGems, takeDraft],
  );

  const confirmTakeGems = useCallback(() => {
    const action = takeGemsActionFromDraft(takeDraft);
    if (!action) {
      setDragMessage(validateTakeGemsConfirm(takeDraft) ?? 'หยิบได้ 1–3 สี');
      return;
    }
    if (action.type === 'take_two') {
      if (gameState.bankGems[action.color] < 4) {
        setDragMessage('หยิบ 2 เม็ดสีเดียวได้เมื่อธนาคารมีอย่างน้อย 4 เม็ด');
        return;
      }
    } else {
      for (const g of action.colors) {
        if (gameState.bankGems[g] < 1) {
          setDragMessage('ธนาคารไม่มีอัญมณีเพียงพอ');
          return;
        }
      }
    }
    send(action);
    setTakeDraft([]);
    setDragMessage(null);
  }, [gameState.bankGems, send, takeDraft]);

  const handleReturnToken = useCallback(
    (kind: SplendorGem | 'gold') => {
      if (!canActReturn || !me) return;
      const result = applyPlayerTokenReturn(returnDraft, kind, me.gems, me.gold, excess);
      if (!result.ok) {
        setDragMessage(result.message);
        return;
      }
      setReturnDraft(result.draft);
      setDragMessage(null);
    },
    [canActReturn, excess, me, returnDraft],
  );

  const handleUnselectReturn = useCallback(
    (kind: SplendorGem | 'gold') => {
      const result = removePlayerTokenReturn(returnDraft, kind);
      if (!result.ok) {
        setDragMessage(result.message);
        return;
      }
      setReturnDraft(result.draft);
      setDragMessage(null);
    },
    [returnDraft],
  );

  const confirmReturn = useCallback(() => {
    const returnSum = sumGems(returnDraft) + returnDraft.gold;
    if (excess <= 0 || returnSum !== excess) return;
    send({
      type: 'return_tokens',
      gems: {
        white: returnDraft.white,
        blue: returnDraft.blue,
        green: returnDraft.green,
        red: returnDraft.red,
        black: returnDraft.black,
      },
      gold: returnDraft.gold,
    });
    setReturnDraft({ ...emptyGems(), gold: 0 });
    setDragMessage(null);
  }, [excess, returnDraft, send]);

  const buySelectedReserved = () => {
    if (!selectedReservedId || !canActPlaying || !me) return;
    const slot = me.reservedSlots.findIndex(
      (s) => s !== null && !('hidden' in s) && s.id === selectedReservedId,
    );
    if (slot < 0) return;
    send({ type: 'buy_reserved', slot });
    setSelectedReservedId(null);
  };

  /** Opens the reserved card's dialog; it can be looked at on any turn. */
  const openReserved = (cardId: string) => setSelectedReservedId(cardId);

  const onDragStart = useCallback(
    (event: DragStartEvent) => {
      const id = String(event.active.id);
      if (id.startsWith(`${SPLENDOR_BANK_DRAG_PREFIX}-`)) {
        const gem = parseBankDragId(id);
        if (gem) setActiveDrag({ source: 'bank', gem });
        return;
      }
      if (id.startsWith(`${SPLENDOR_DRAFT_DRAG_PREFIX}-`)) {
        const idx = parseDraftDragId(id);
        if (idx !== null && takeDraft[idx]) {
          setActiveDrag({ source: 'draft', gem: takeDraft[idx] });
        }
        return;
      }
      if (id.startsWith(`${SPLENDOR_PLAYER_DRAG_PREFIX}-`)) {
        const kind = parsePlayerDragId(id);
        if (kind) setActiveDrag({ source: 'player', gem: kind });
      }
    },
    [takeDraft],
  );

  const onDragEnd = useCallback(
    (event: DragEndEvent) => {
      setActiveDrag(null);
      const activeId = String(event.active.id);
      const overId = event.over?.id ? String(event.over.id) : null;

      if (
        activeId.startsWith(`${SPLENDOR_BANK_DRAG_PREFIX}-`) &&
        overId === SPLENDOR_PLAYER_DROP_ID
      ) {
        const gem = parseBankDragId(activeId);
        if (gem) handleBankGem(gem);
        return;
      }

      if (
        activeId.startsWith(`${SPLENDOR_DRAFT_DRAG_PREFIX}-`) &&
        overId === SPLENDOR_BANK_DROP_ID &&
        canActPlaying
      ) {
        const idx = parseDraftDragId(activeId);
        if (idx !== null) {
          setTakeDraft((prev) => prev.filter((_, i) => i !== idx));
          setDragMessage(null);
        }
        return;
      }

      if (
        activeId.startsWith(`${SPLENDOR_PLAYER_DRAG_PREFIX}-`) &&
        overId === SPLENDOR_BANK_DROP_ID &&
        canActReturn
      ) {
        const kind = parsePlayerDragId(activeId);
        if (kind) handleReturnToken(kind);
      }
    },
    [canActPlaying, canActReturn, handleBankGem, handleReturnToken],
  );

  useYourTurnToast(
    Boolean(canActPlaying || canActReturn || canPickNoble),
    gameState.phase !== 'game_over',
  );

  const iWon = gameState.result?.winners.includes(myId) ?? false;
  const gameOver = gameState.phase === 'game_over';
  const currentName =
    gameState.players.find((p) => p.id === gameState.currentPlayerId)?.name ?? 'ผู้เล่น';

  const selectedReserved = useMemo(() => {
    if (!selectedReservedId || !me) return null;
    for (const slot of buildReserveDockSlots(me.reservedSlots)) {
      if (slot.kind === 'card' && slot.card.id === selectedReservedId) return slot.card;
    }
    return null;
  }, [me, selectedReservedId]);

  const turn = gameOver ? (
    <TurnBanner tone="waiting">เกมจบแล้ว</TurnBanner>
  ) : canActReturn ? (
    <TurnBanner tone="you">ตาคุณ — คืนโทเคน {excess} เม็ด</TurnBanner>
  ) : canPickNoble ? (
    <TurnBanner tone="you">ตาคุณ — เลือกโนเบิล</TurnBanner>
  ) : canActPlaying ? (
    <TurnBanner tone="you">ตาคุณ — หยิบอัญมณี จอง หรือซื้อการ์ด</TurnBanner>
  ) : (
    <TurnBanner tone="other">
      {gameState.phase === 'return_tokens'
        ? `${currentName} กำลังคืนโทเคน`
        : gameState.phase === 'noble_pick'
          ? `${currentName} กำลังเลือกโนเบิล`
          : `ตาของ ${currentName}`}
    </TurnBanner>
  );

  return (
    <DndContext
      sensors={playSensors}
      collisionDetection={pointerWithin}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
    >
      <GameTable
        className={cn('spl-page', isDragging && 'spl-page--dragging')}
        topBar={
          <GameTopBar
            title="Splendor"
            meta={
              gameState.finalRoundNotice ? (
                <>
                  <strong className="spl-final-round">รอบสุดท้าย</strong> · ถึง 15 แต้มแล้ว
                </>
              ) : (
                'ถึง 15 แต้มก่อนชนะ'
              )
            }
            turn={turn}
            onLeave={onLeave}
            onRestart={onRestart}
          />
        }
        seats={
          <SplendorSeats
            players={gameState.players}
            myId={myId}
            currentPlayerId={gameState.currentPlayerId}
            gameOver={gameOver}
          />
        }
        notice={
          me && dragMessage ? (
            <Notice tone="error" onDismiss={() => setDragMessage(null)}>
              {dragMessage}
            </Notice>
          ) : undefined
        }
        actions={
          me ? (
            <SplendorTurnActions
              canActPlaying={canActPlaying}
              canActReturn={canActReturn}
              takeDraft={takeDraft}
              returnDraft={returnDraft}
              excess={excess}
              idleText={gameState.lastEvent ?? (gameOver ? 'เกมจบแล้ว' : `รอ ${currentName} เล่น`)}
              onConfirmTakeGems={confirmTakeGems}
              onClearTakeDraft={() => setTakeDraft([])}
              onRemoveTakeDraft={(idx) => {
                setTakeDraft((prev) => prev.filter((_, i) => i !== idx));
                setDragMessage(null);
              }}
              onConfirmReturn={confirmReturn}
              onClearReturnDraft={() => {
                setReturnDraft({ ...emptyGems(), gold: 0 });
                setDragMessage(null);
              }}
              onUnselectReturn={handleUnselectReturn}
            />
          ) : undefined
        }
        dock={
          me ? (
            <SplendorHandDock
              me={me}
              canActPlaying={canActPlaying}
              canActReturn={canActReturn}
              returnDraft={returnDraft}
              excess={excess}
              selectedReservedId={selectedReservedId}
              onSelectReturn={handleReturnToken}
              onSelectReserved={openReserved}
            />
          ) : undefined
        }
      >
        <SplendorBoard
          nobles={gameState.nobles}
          visible={gameState.visible}
          deckSizes={gameState.deckSizes}
          bankGems={gameState.bankGems}
          bankGold={gameState.bankGold}
          canActPlaying={canActPlaying}
          affordContext={
            canActPlaying && me ? { gems: me.gems, gold: me.gold, bonuses: me.bonuses } : null
          }
          bankDropMode={
            canActReturn ? 'return' : canActPlaying && takeDraft.length > 0 ? 'undo' : null
          }
          onCardClick={me ? setTablePick : undefined}
          onDeckClick={setDeckPick}
          onBankGemClick={handleBankGem}
        />
      </GameTable>

      <DragOverlay dropAnimation={null}>
        {activeDrag ? (
          <SplendorChip kind={activeDrag.gem} size="lg" className="spl-drag-overlay" />
        ) : null}
      </DragOverlay>

      {canPickNoble && gameState.noblePickOptions && (
        <SplendorNoblePick
          nobles={gameState.nobles}
          optionIds={gameState.noblePickOptions}
          onChoose={(nobleId) => send({ type: 'choose_noble', nobleId })}
        />
      )}

      {tablePick && me && (
        <SplendorCardModal
          level={tablePick.level}
          card={tablePick.card}
          gems={me.gems}
          gold={me.gold}
          bonuses={me.bonuses}
          canAct={canActPlaying}
          canReserve={canReserve}
          onBuy={() => {
            send({
              type: 'buy_table',
              level: tablePick.level,
              slot: tablePick.slot,
            });
            setTablePick(null);
          }}
          onReserve={() => {
            send({
              type: 'reserve_table',
              level: tablePick.level,
              slot: tablePick.slot,
            });
            setTablePick(null);
          }}
          onClose={() => setTablePick(null)}
        />
      )}

      {selectedReserved && me && (
        <SplendorCardModal
          level={selectedReserved.level}
          card={selectedReserved}
          gems={me.gems}
          gold={me.gold}
          bonuses={me.bonuses}
          canAct={canActPlaying}
          onBuy={buySelectedReserved}
          onClose={() => setSelectedReservedId(null)}
        />
      )}

      {deckPick !== null && (
        <SplendorDeckModal
          level={deckPick}
          deckCount={gameState.deckSizes[deckPick - 1]}
          canReserve={canReserve}
          onReserve={() => {
            send({ type: 'reserve_deck', level: deckPick });
            setDeckPick(null);
          }}
          onClose={() => setDeckPick(null)}
        />
      )}

      {gameOver && gameState.result ? (
        <GameOverModal
          titleId={GAME_OVER_TITLE_ID}
          onLeave={onLeave}
          onRestart={onRestart}
          tone={iWon ? 'win' : 'default'}
          panelClassName="spl-game-over"
        >
          <SplendorGameOverBody
            titleId={GAME_OVER_TITLE_ID}
            iWon={iWon}
            reason={gameState.result.reason}
            rows={gameState.finalScoreSummary ?? []}
            myId={myId}
          />
        </GameOverModal>
      ) : null}
    </DndContext>
  );
}
