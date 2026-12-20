import { useEffect, useMemo, useState } from 'react';
import {
  SIX_NIMMT_ROW_MAX_BEFORE_TAKE,
  bullheadsForCard,
  type SixNimmtAction,
  type SixNimmtPlayerView,
} from 'shared';
import { GameSoundButton } from '../../components/game-motion/GameSoundButton';
import { GameOverModal, GamePlayHeader, GameShell } from '../../components/game-shell';
import {
  PLAYER_HAND_DOCK_RESERVE_PX,
  PlayerHand,
  useHandOrder,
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
import { buildSixNimmtRosterSeats } from './sixNimmtRosterSeats';
import { useSixNimmtMotion } from './useSixNimmtMotion';
import './six-nimmt.css';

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
  const motion = useSixNimmtMotion(view, myId);
  const handOrder = useHandOrder();
  const narrow = useIsNarrow();
  const layout = narrow ? MOBILE_SIX_NIMMT_LAYOUT : DEFAULT_SIX_NIMMT_LAYOUT;
  const rosterSeats = useMemo(() => buildSixNimmtRosterSeats(view), [view]);

  const isGameOver = view.phase === 'game_over';
  const canSelect = view.phase === 'select_card' && view.canAct && view.pendingQueue.length === 0;
  const isChoosing = view.phase === 'choose_row' && view.choosingPlayerId === myId;
  const isMyTurn = (canSelect || isChoosing) && !isGameOver;
  useYourTurnToast(isMyTurn, !isGameOver);

  const send = (action: SixNimmtAction) => sendAction(action);
  const me = view.players.find((p) => p.id === myId);
  const iWon = Boolean(view.result?.winners.includes(myId));
  const lastStep = view.lastTurnResolution[view.lastTurnResolution.length - 1];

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
            ? 'เลือกการ์ด 1 ใบ'
            : `รอผู้เล่นเลือก · ตา ${view.turnNo}/10`;

  return (
    <GameShell className="sn-page" style={{ paddingBottom: PLAYER_HAND_DOCK_RESERVE_PX }}>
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
        seats={rosterSeats}
        myId={myId}
        ariaLabel="สถานะผู้เล่น 6 nimmt!"
        storageKey="6-nimmt.rail"
        headerActions={<GameSoundButton sound={motion.sound} mute={motion.mute} />}
        meta={
          <p className="m-0 text-sm text-[var(--text-muted)]">
            คะแนนของคุณ:{' '}
            <strong className="inline-flex items-center gap-1">
              <img src={SIX_NIMMT_BULLHEAD} alt="" className="h-4 w-4 object-contain" aria-hidden />
              {me?.totalPenalty ?? 0}
            </strong>
            {' · '}
            {view.deckMode === 'tactics' ? 'Tactics' : 'Standard'}
            {view.mySelectedCard != null ? ` · เลือกไว้ ${view.mySelectedCard}` : ''}
          </p>
        }
      />

      <div
        data-sn-table
        className="sn-table card relative mt-2"
        style={{
          backgroundImage: `linear-gradient(180deg, rgba(12,18,12,0.55), rgba(12,18,12,0.72)), url(${SIX_NIMMT_TABLE_BG})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          padding: `${layout.tablePadRem}rem`,
        }}
      >
        {view.revealedPlays && view.revealedPlays.length > 0 ? (
          <div data-sn-reveal className="sn-reveal mb-3" aria-label="การ์ดที่เปิดในตานี้">
            {view.revealedPlays.map((play) => {
              const name = view.players.find((p) => p.id === play.playerId)?.name ?? play.playerId;
              const pending = view.pendingQueue.some(
                (p) => p.playerId === play.playerId && p.card === play.card,
              );
              const step = view.lastTurnResolution.find(
                (s) => s.playerId === play.playerId && s.card === play.card,
              );
              return (
                <div key={`${play.playerId}-${play.card}`} className="sn-reveal__item">
                  <div style={{ width: `${layout.cardWidthRem * 0.85}rem` }}>
                    <SixNimmtCard
                      value={play.card}
                      highlight={lastStep?.card === play.card}
                      compact
                      className={cn(pending && 'opacity-60')}
                    />
                  </div>
                  <span className="sn-reveal__name" title={name}>
                    {name}
                    {step?.tookRow ? ` +${step.bullheadsGained}` : ''}
                  </span>
                </div>
              );
            })}
          </div>
        ) : null}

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
                        style={{ width: `${layout.cardWidthRem}rem` }}
                      >
                        {card != null ? (
                          <SixNimmtCard
                            value={card}
                            highlight={lastStep?.card === card && lastStep.targetRow === rowIndex}
                          />
                        ) : null}
                      </div>
                    );
                  })}
                  <div
                    className={cn('sn-slot', atDanger && 'sn-slot--danger')}
                    style={{ width: `${layout.cardWidthRem * 0.72}rem` }}
                    title={atDanger ? 'ใบถัดไปจะเก็บทั้งแถว!' : 'ช่องที่ 6 — อันตราย'}
                    aria-label={atDanger ? 'แถวเต็ม — ใบถัดไปเก็บทั้งแถว' : 'ช่องที่ 6'}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {view.lastTurnResolution.length > 0 && view.phase === 'select_card' ? (
          <div className="mt-3 rounded-lg bg-black/35 p-2 text-sm text-white/90">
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
      </div>

      {view.hand.length > 0 ? (
        <PlayerHand
          {...handOrder}
          cards={view.hand}
          getCardId={(n: number) => String(n)}
          dragMode="none"
          dockPeek
          selectedIds={view.mySelectedCard != null ? [String(view.mySelectedCard)] : []}
          onSelectToggle={
            canSelect
              ? (id) => {
                  const card = Number(id);
                  if (!view.hand.includes(card)) return;
                  send({ type: 'select_card', card });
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
            <SixNimmtCard value={card} highlight={isSelected} className="!w-full" />
          )}
          className="sn-player-hand"
          aria-label="มือของคุณ"
        />
      ) : null}

      {view.phase === 'choose_row' ? (
        <Dialog
          open
          onOpenChange={() => {}}
          dismissible={false}
          aria-labelledby="sn-choose-title"
          overlayClassName="room-night-dialog-overlay"
          contentClassName="room-night-dialog max-w-3xl rounded-card border border-rule bg-paper-2 p-4"
        >
          <h2 id="sn-choose-title" className="mb-2 text-lg font-semibold">
            {isChoosing
              ? `เลือกแถวสำหรับการ์ด ${view.choosingCard}`
              : `รอเลือกแถวสำหรับ ${view.choosingCard}`}
          </h2>
          <p className="mb-3 text-sm text-[var(--text-muted)]">
            การ์ดต่ำกว่าทุกแถว — เก็บทั้งแถวที่เลือก แล้ววางการ์ดเป็นใบแรกของแถวนั้น
          </p>
          <div className="sn-choose-grid">
            {view.rows.map((row, rowIndex) => {
              const bulls = row.reduce((s, c) => s + bullheadsForCard(c), 0);
              return (
                <button
                  key={rowIndex}
                  type="button"
                  disabled={!isChoosing}
                  className={cn(
                    'rounded-lg border border-white/15 bg-black/30 p-2 text-left transition',
                    isChoosing && 'hover:border-[var(--sn-highlight)] hover:bg-black/45',
                    !isChoosing && 'opacity-70',
                  )}
                  onClick={() => {
                    if (!isChoosing) return;
                    send({ type: 'choose_row', rowIndex: rowIndex as 0 | 1 | 2 | 3 });
                  }}
                >
                  <div className="mb-1 flex items-center justify-between text-sm font-semibold">
                    <span>แถว {rowIndex + 1}</span>
                    <span className="inline-flex items-center gap-1">
                      <img
                        src={SIX_NIMMT_BULLHEAD}
                        alt=""
                        className="h-3.5 w-3.5 object-contain"
                        aria-hidden
                      />
                      {bulls}
                    </span>
                  </div>
                  <div className="flex gap-1 overflow-x-auto">
                    {row.map((c) => (
                      <div key={c} style={{ width: '2.4rem', flex: '0 0 auto' }}>
                        <SixNimmtCard value={c} compact showBullBadge={false} />
                      </div>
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
