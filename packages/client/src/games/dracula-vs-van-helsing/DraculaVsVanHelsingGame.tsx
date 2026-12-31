import { useEffect, useMemo, useState } from 'react';
import {
  DVH_COLOR_HEX,
  DVH_COLOR_LABEL_TH,
  DVH_ROLE_LABEL_TH,
  isDvhDistrictIndex,
  type DvhAction,
  type DvhColor,
  type DvhDistrictIndex,
  type DvhPlayerView,
  type DvhViewCard,
} from 'shared';
import { GameSoundButton } from '../../components/game-motion/GameSoundButton';
import {
  GameCardActionModal,
  GameOverModal,
  GamePlayHeader,
  GameShell,
} from '../../components/game-shell';
import { PLAYER_HAND_DOCK_RESERVE_PX, PlayerHand } from '../../components/player-hand';
import { PlayerStatusRail } from '../../components/player-status';
import { Button, Dialog } from '../../components/ui';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import { cn } from '../../utils/cn';
import {
  DVH_TITLE,
  dvhCardAlt,
  dvhCardBackUrl,
  dvhCardFaceUrl,
  dvhCardImgOnError,
  dvhImgOnError,
  dvhTokenUrl,
  dvhViewCardImage,
} from './art';
import { DvhCardFace } from './components/DvhCardFace';
import { DvhDistrictColumn } from './components/DvhDistrictColumn';
import { buildDvhRosterSeats } from './components/dvhRosterSeats';
import { dvhTokenPlaceholderDataUrl } from './placeholders';
import { useDvhMotion } from './useDvhMotion';

type Props = {
  gameState: DvhPlayerView;
  myId: string;
  sendAction: (action: unknown) => void;
  onLeave: () => void;
  onRestart?: () => void;
};

export function DraculaVsVanHelsingGame({
  gameState,
  myId,
  sendAction,
  onLeave,
  onRestart,
}: Props) {
  const view = gameState;
  const motion = useDvhMotion(view);
  const isGameOver = view.phase === 'game_over';
  const isMyTurn = view.canAct && !isGameOver;
  useYourTurnToast(isMyTurn && view.phase !== 'resolving', !isGameOver);

  const [selectedSlot, setSelectedSlot] = useState<DvhDistrictIndex | null>(null);
  const [showDiscard, setShowDiscard] = useState(false);

  useEffect(() => {
    setSelectedSlot(null);
  }, [view.phase, view.currentPlayerId, view.pendingEffect, view.round]);

  const send = (action: DvhAction) => sendAction(action);

  const mySeat = view.seats.find((s) => s.id === myId);
  const oppSeat = view.seats.find((s) => s.id !== myId);
  const rosterSeats = useMemo(() => buildDvhRosterSeats(view), [view]);

  const mySlots = mySeat?.slots ?? null;
  const handCards = useMemo(() => {
    if (!mySlots) return [] as Array<DvhViewCard & { slot: DvhDistrictIndex }>;
    return mySlots.map((card, i) => ({ ...card, slot: i as DvhDistrictIndex }));
  }, [mySlots]);

  const drawn = view.drawnCard;
  const drawnPublic = view.drawnCardPublic;
  const showDrawn = drawn ?? (drawnPublic && view.currentPlayerId !== myId ? drawnPublic : null);

  const pe = view.pendingEffect;
  const effectModalOpen =
    view.phase === 'effect' && view.pendingEffectPlayerId === myId && pe != null;

  const subtitle = (() => {
    if (isGameOver) return 'เกมจบแล้ว';
    if (view.phase === 'resolving') return `สรุปเขต · รอบ ${view.round}`;
    if (view.phase === 'drawn' && view.currentPlayerId === myId) {
      return 'ทิ้งการ์ดที่จั่ว หรือสลับกับช่องแล้วทิ้งใบเดิม';
    }
    if (view.phase === 'effect' && view.pendingEffectPlayerId === myId) {
      if (pe?.kind === 'reveal_own') return 'เลือกเปิดการ์ดของตัวเอง';
      if (pe?.kind === 'reveal_opponent') return 'เลือกเปิดการ์ดคู่แข่ง';
      if (pe?.kind === 'swap_own') {
        return pe.firstSlot == null ? 'เลือกการ์ดใบแรกที่จะสลับ' : 'เลือกการ์ดใบที่สอง';
      }
      if (pe?.kind === 'swap_district') return 'เลือกเขตที่จะสลับกับคู่แข่ง';
      if (pe?.kind === 'swap_trump') return 'เลือกสีมาเป็นทรัมป์ใหม่';
    }
    if (view.canAct && view.phase === 'turn') {
      return view.canCallEnd ? 'จั่วการ์ด หรือเรียกจบรอบ' : 'จั่วการ์ดจากกอง';
    }
    const waiter = view.seats.find((s) => s.id === view.currentPlayerId);
    return `ตาของ ${waiter?.name ?? '…'}`;
  })();

  const onHandSelect = (id: string) => {
    const entry = handCards.find((c) => c.id === id);
    if (!entry) return;
    const slot = entry.slot;

    if (view.phase === 'drawn' && view.canAct) {
      setSelectedSlot((prev) => (prev === slot ? null : slot));
      return;
    }
    if (view.phase === 'effect' && view.pendingEffectPlayerId === myId) {
      if (pe?.kind === 'reveal_own' || pe?.kind === 'swap_own') {
        send({ type: 'choose_own_slot', slot });
      } else if (pe?.kind === 'swap_district') {
        send({ type: 'choose_district', district: slot });
      }
    }
  };

  const canDiscardDrawn =
    view.phase === 'drawn' &&
    view.canAct &&
    drawn != null &&
    (drawn.value !== 8 || view.canDiscardDrawnAsEight);

  const iWon = Boolean(view.result?.winners.includes(myId));

  return (
    <GameShell className="dvh-page" style={{ paddingBottom: PLAYER_HAND_DOCK_RESERVE_PX }}>
      <GamePlayHeader
        title={DVH_TITLE}
        subtitle={
          <span className="inline-flex flex-wrap items-center gap-2">
            <span className="font-semibold tabular-nums">
              รอบ {view.round}/{view.maxRounds}
            </span>
            <span aria-hidden>·</span>
            <span>{subtitle}</span>
          </span>
        }
        onLeave={onLeave}
        onRestart={onRestart}
        leaveLabel={isGameOver ? 'full' : 'short'}
        trailing={<GameSoundButton sound={motion.sound} mute={motion.mute} />}
      />

      <PlayerStatusRail
        myId={myId}
        ariaLabel="สถานะผู้เล่น Dracula vs Van Helsing"
        seats={rosterSeats}
        storageKey="dvh.player-status.compact"
      />

      <section className="card space-y-2 p-2.5 sm:space-y-3 sm:p-4" data-dvh-board>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="font-semibold text-[var(--text-1)]">HP {view.draculaHp}</span>
            <span className="inline-flex items-center gap-0.5" aria-hidden>
              {Array.from({ length: Math.min(12, view.draculaHp) }, (_, i) => (
                <img
                  key={i}
                  src={dvhTokenUrl('hp')}
                  alt=""
                  className="h-3.5 w-3.5"
                  onError={dvhImgOnError(dvhTokenPlaceholderDataUrl('hp'))}
                />
              ))}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm">
            <span className="text-[var(--text-muted)]">อันดับสี</span>
            {view.colorRanking.map((color, i) => (
              <span
                key={color}
                className={cn(
                  'inline-flex h-7 min-w-7 items-center justify-center rounded-full px-1.5 text-[0.65rem] font-bold text-white',
                  i === 0 && 'ring-2 ring-[var(--color-pear)]',
                )}
                style={{ background: DVH_COLOR_HEX[color] }}
                title={
                  i === 0 ? `ทรัมป์ · ${DVH_COLOR_LABEL_TH[color]}` : DVH_COLOR_LABEL_TH[color]
                }
              >
                {i === 0 ? 'T' : i}
              </span>
            ))}
          </div>
        </div>

        <p
          className={cn('text-sm', isMyTurn && 'font-medium text-[var(--color-pear)]')}
          aria-live="polite"
        >
          {view.lastEvent}
        </p>

        <div className="flex gap-0.5 sm:gap-1" aria-label="5 เขตเมือง">
          {[0, 1, 2, 3, 4].map((i) => {
            const idx = i as DvhDistrictIndex;
            const oppCard = oppSeat?.slots[idx];
            const ownCard = mySeat?.slots[idx];
            if (!oppCard || !ownCard) return null;
            return (
              <DvhDistrictColumn
                key={idx}
                index={idx}
                district={view.districts[idx]!}
                opponentCard={oppCard}
                ownCard={ownCard}
                showOwnOnBoard={view.phase === 'resolving' || view.phase === 'game_over'}
                selected={selectedSlot === idx}
                opponentSelected={
                  pe?.kind === 'reveal_opponent' && view.pendingEffectPlayerId === myId
                    ? false
                    : undefined
                }
                highlight={
                  (pe?.kind === 'swap_own' && pe.firstSlot === idx) ||
                  (view.phase === 'resolving' && view.resolution.some((r) => r.district === idx))
                }
                onSelectOwn={
                  view.phase === 'drawn' && view.canAct
                    ? () => setSelectedSlot((p) => (p === idx ? null : idx))
                    : view.phase === 'effect' && view.pendingEffectPlayerId === myId
                      ? () => {
                          if (pe?.kind === 'reveal_own' || pe?.kind === 'swap_own') {
                            send({ type: 'choose_own_slot', slot: idx });
                          } else if (pe?.kind === 'swap_district') {
                            send({ type: 'choose_district', district: idx });
                          }
                        }
                      : undefined
                }
                onSelectOpponent={
                  view.phase === 'effect' &&
                  view.pendingEffectPlayerId === myId &&
                  pe?.kind === 'reveal_opponent'
                    ? () => send({ type: 'choose_opponent_slot', slot: idx })
                    : undefined
                }
              />
            );
          })}
        </div>

        <div className="flex flex-wrap items-stretch gap-2">
          <div className="flex min-w-[4.5rem] flex-col items-center gap-1 rounded-lg border border-[var(--border-1)] bg-[var(--bg-secondary)] p-2">
            <span className="text-[0.65rem] text-[var(--text-muted)]">กองจั่ว</span>
            <div className="relative">
              <div className="h-[4.25rem] w-[3rem] rounded-md border border-[var(--border-1)] bg-[#1e1520] sm:h-[4.75rem] sm:w-[3.35rem]" />
              {view.revealedDeckTopCard ? (
                <div className="absolute inset-0">
                  <DvhCardFace card={view.revealedDeckTopCard} size="sm" />
                </div>
              ) : null}
            </div>
            <span className="text-xs tabular-nums">{view.deckCount}</span>
          </div>

          <button
            type="button"
            className="flex min-w-[4.5rem] flex-col items-center gap-1 rounded-lg border border-[var(--border-1)] bg-[var(--bg-secondary)] p-2"
            onClick={() => setShowDiscard(true)}
          >
            <span className="text-[0.65rem] text-[var(--text-muted)]">กองทิ้ง</span>
            {view.discard.length > 0 ? (
              <DvhCardFace card={view.discard[view.discard.length - 1]!} size="sm" />
            ) : (
              <div className="flex h-[4.25rem] w-[3rem] items-center justify-center rounded-md border border-dashed border-[var(--border-1)] text-[0.65rem] text-[var(--text-muted)] sm:h-[4.75rem] sm:w-[3.35rem]">
                ว่าง
              </div>
            )}
            <span className="text-xs tabular-nums">{view.discard.length} · ดู</span>
          </button>

          {showDrawn ? (
            <div className="flex min-w-[5rem] flex-col items-center gap-1 rounded-lg border border-[var(--color-pear)]/40 bg-[var(--bg-elevated)] p-2">
              <span className="text-[0.65rem] text-[var(--text-muted)]">การ์ดที่จั่ว</span>
              <DvhCardFace card={showDrawn} size="md" />
            </div>
          ) : null}
        </div>

        {view.phase === 'resolving' || (isGameOver && view.resolution.length > 0) ? (
          <ul className="max-h-36 space-y-1 overflow-y-auto rounded-lg border border-[var(--border-1)] bg-[var(--bg-secondary)] p-2 text-xs sm:text-sm">
            {view.resolution.map((r) => (
              <li key={r.district}>
                เขต {r.district + 1}: {DVH_ROLE_LABEL_TH[r.winner]} — {r.reason}
                {r.endedGame ? ' · จบเกม' : ''}
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      {view.canAct && !isGameOver ? (
        <div className="sticky bottom-[calc(10.5rem+0.5rem)] z-20 flex flex-wrap justify-center gap-2 rounded-xl border border-[var(--border-1)] bg-[var(--bg-elevated)]/95 p-2 shadow-lg backdrop-blur md:static md:justify-start md:bg-transparent md:p-0 md:shadow-none md:backdrop-blur-none">
          {view.phase === 'turn' ? (
            <>
              <Button type="button" onClick={() => send({ type: 'draw' })}>
                จั่วการ์ด
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={!view.canCallEnd}
                onClick={() => send({ type: 'call_end' })}
              >
                เรียกจบรอบ
              </Button>
            </>
          ) : null}
          {view.phase === 'drawn' ? (
            <>
              <Button
                type="button"
                disabled={!canDiscardDrawn}
                onClick={() => send({ type: 'discard_drawn' })}
              >
                ทิ้งใบที่จั่ว
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={selectedSlot == null}
                onClick={() => {
                  if (selectedSlot == null || !isDvhDistrictIndex(selectedSlot)) return;
                  send({ type: 'swap_drawn', slot: selectedSlot });
                }}
              >
                สลับช่องแล้วทิ้ง
              </Button>
            </>
          ) : null}
          {view.phase === 'resolving' ? (
            <Button type="button" onClick={() => send({ type: 'ack_resolution' })}>
              พร้อมรอบถัดไป
            </Button>
          ) : null}
        </div>
      ) : null}

      {mySeat ? (
        <PlayerHand
          cards={handCards}
          getCardId={(c) => c.id}
          selectedIds={
            selectedSlot != null ? ([handCards[selectedSlot]?.id].filter(Boolean) as string[]) : []
          }
          onSelectToggle={onHandSelect}
          dragMode="none"
          aria-label="ที่วางการ์ดของคุณ (เขต 1–5)"
          renderCard={({ card, isSelected }) => (
            <div className="relative">
              <span className="absolute -top-2 left-1/2 z-10 -translate-x-1/2 rounded bg-black/60 px-1 text-[0.6rem] text-white">
                {card.slot + 1}
              </span>
              <DvhCardFace card={card} size="lg" selected={isSelected} />
            </div>
          )}
          getPreview={(card) => ({
            src: dvhViewCardImage(card),
            alt: dvhCardAlt(card),
            caption: `เขต ${card.slot + 1}`,
          })}
        />
      ) : null}

      <GameCardActionModal
        open={effectModalOpen && pe?.kind === 'swap_trump'}
        onOpenChange={() => undefined}
        dismissible={false}
        titleId="dvh-trump-title"
        descriptionId="dvh-trump-desc"
        title="สลับทรัมป์"
        description="เลือกสีมาเป็นทรัมป์ใหม่ (สีเดิมไปอยู่ในอันดับที่เลือก)"
        cardSrc={dvhCardBackUrl()}
        cardAlt="เอฟเฟกต์ 7"
        footer={null}
      >
        <div className="grid grid-cols-2 gap-2">
          {view.colorRanking
            .filter((c) => c !== view.trumpColor)
            .map((color) => (
              <Button
                key={color}
                type="button"
                onClick={() => send({ type: 'choose_trump_swap', color: color as DvhColor })}
                style={{ background: DVH_COLOR_HEX[color] }}
                className="text-white"
              >
                {DVH_COLOR_LABEL_TH[color]}
              </Button>
            ))}
        </div>
      </GameCardActionModal>

      <Dialog
        open={showDiscard}
        onOpenChange={setShowDiscard}
        aria-labelledby="dvh-discard-title"
        overlayClassName="room-night-dialog-overlay"
        contentClassName="room-night-dialog rounded-card border border-rule bg-paper-2 text-ink max-w-lg"
      >
        <h2 id="dvh-discard-title" className="mb-2 text-lg font-semibold">
          กองทิ้ง ({view.discard.length})
        </h2>
        <p className="mb-3 text-sm text-[var(--text-muted)]">ดูได้ตลอดเวลา — ใบล่าสุดอยู่ท้ายสุด</p>
        <div className="flex max-h-64 flex-wrap gap-2 overflow-y-auto">
          {view.discard.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)]">ยังว่าง</p>
          ) : (
            view.discard.map((c) => (
              <img
                key={`${c.id}-${c.revealed}`}
                src={dvhCardFaceUrl(c.color, c.value)}
                alt={dvhCardAlt(c)}
                className="h-20 w-14 rounded-md object-cover"
                onError={dvhCardImgOnError(c.color, c.value)}
              />
            ))
          )}
        </div>
        <div className="mt-4 flex justify-end">
          <Button type="button" variant="secondary" onClick={() => setShowDiscard(false)}>
            ปิด
          </Button>
        </div>
      </Dialog>

      {isGameOver && view.result ? (
        <GameOverModal
          titleId="dvh-game-over"
          gameId="dracula-vs-van-helsing"
          onLeave={onLeave}
          onRestart={onRestart}
          tone={iWon ? 'win' : 'lose'}
        >
          <div className="space-y-2 text-sm">
            <p className="font-medium">{view.result.reason}</p>
            {view.seats.map((s) => (
              <div key={s.id} className="flex items-center justify-between gap-2">
                <span>
                  {s.name} · {DVH_ROLE_LABEL_TH[s.role]}
                </span>
                <span>{view.result?.winners.includes(s.id) ? 'ชนะ' : 'แพ้'}</span>
              </div>
            ))}
            <p className="text-[var(--text-muted)]">
              HP เหลือ {view.draculaHp} · รอบ {view.round}/{view.maxRounds}
            </p>
          </div>
        </GameOverModal>
      ) : null}
    </GameShell>
  );
}
