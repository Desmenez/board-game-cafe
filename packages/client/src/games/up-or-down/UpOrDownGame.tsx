import { useEffect, useMemo, useRef, useState } from 'react';
import type { UpOrDownAction, UpOrDownPlayerView } from 'shared';
import { GameSoundButton } from '../../components/game-motion/GameSoundButton';
import { GameOverModal, GamePlayHeader, GameShell } from '../../components/game-shell';
import {
  PlayerHand,
  PLAYER_HAND_DOCK_RESERVE_PX,
  useHandOrder,
  useNewlyDrawnCardIds,
} from '../../components/player-hand';
import { PlayerStatusRail } from '../../components/player-status';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import { cn } from '../../utils/cn';
import { UOD_TITLE, upOrDownCardAlt, upOrDownCardImage } from './art';
import { DEFAULT_UP_OR_DOWN_LAYOUT, MOBILE_UP_OR_DOWN_LAYOUT } from './boardLayout';
import { UpOrDownCardFace } from './components/UpOrDownCardFace';
import { UpOrDownColumns } from './components/UpOrDownColumns';
import { UpOrDownDisplay } from './components/UpOrDownDisplay';
import { UpOrDownGameOverBody } from './components/UpOrDownGameOverBody';
import { buildUpOrDownRosterSeats } from './components/upOrDownRosterSeats';
import { useUpOrDownMotion } from './useUpOrDownMotion';
import './up-or-down.css';

type Props = {
  gameState: UpOrDownPlayerView;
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

/**
 * Extra clearance beyond PLAYER_HAND_DOCK_RESERVE_PX.
 * Full (non-peek) dock with UOD card sizing is ~200–230px; reserve 168 + this.
 */
const HAND_CLEARANCE_PX = 96;

export function UpOrDownGame({ gameState, myId, sendAction, onLeave, onRestart }: Props) {
  const view = gameState;
  const handOrder = useHandOrder();
  const faceDownRef = useRef<HTMLElement | null>(null);
  const [drawFromRect, setDrawFromRect] = useState<DOMRect | null>(null);
  const narrow = useIsNarrow();
  const layout = narrow ? MOBILE_UP_OR_DOWN_LAYOUT : DEFAULT_UP_OR_DOWN_LAYOUT;

  const isMyTurn = view.phase === 'playing' && view.currentPlayerId === myId && view.canAct;
  const canPlay = isMyTurn && view.turnStep === 'play';
  const canTake = isMyTurn && view.turnStep === 'take';
  const canPlace = isMyTurn && view.turnStep === 'place';
  const canDraw = isMyTurn && view.turnStep === 'draw';
  const isGameOver = view.phase === 'game_over';
  const showHand = view.myHand.length > 0;

  useYourTurnToast(isMyTurn && !isGameOver, !isGameOver);

  const motion = useUpOrDownMotion(view, myId);

  const me = view.players.find((p) => p.id === myId);
  const opponents = view.players.filter((p) => p.id !== myId);
  const activePlayer = view.players.find((p) => p.id === view.currentPlayerId);
  const rosterSeats = useMemo(() => buildUpOrDownRosterSeats(view), [view]);
  const iWon = Boolean(view.result?.winners.includes(myId));

  const handIds = useMemo(() => view.myHand.map(String), [view.myHand]);
  const newlyDrawn = useNewlyDrawnCardIds(handIds);

  const send = (action: UpOrDownAction) => sendAction(action);

  const stepHint = (() => {
    if (isGameOver) return 'เกมจบแล้ว';
    if (!isMyTurn) return `รอ ${activePlayer?.name ?? '…'}…`;
    switch (view.turnStep) {
      case 'play':
        return 'เลือกการ์ดจากมือ ใส่ลงวงแสดง';
      case 'take':
        return 'เลือกใบข้างเคียงของใบที่เพิ่งเล่น';
      case 'place':
        return view.mustDiscardColumn
          ? 'ทิ้งคอลัมน์หนึ่งกอง แล้วเริ่มคอลัมน์ใหม่ด้วยใบที่เก็บ'
          : 'วางลงคอลัมน์ / เปิดคอลัมน์ใหม่ หรือทิ้งคอลัมน์';
      case 'draw':
        return 'จั่วจากกองคว่ำหรือกองหงาย';
      default:
        return view.lastEvent;
    }
  })();

  const lengthLabel = view.gameLength === 'short' ? 'เกมสั้น' : 'ปกติ';

  return (
    <GameShell className="uod-page">
      <GamePlayHeader
        title={UOD_TITLE}
        subtitle={
          <span className="inline-flex flex-wrap items-center gap-2">
            <span>{lengthLabel}</span>
            <span aria-hidden>·</span>
            <span>{stepHint}</span>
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

      <section className="card uod-table space-y-3 p-3 sm:p-4">
        <p className={cn('uod-hint', isMyTurn && 'uod-hint--active')} aria-live="polite">
          {stepHint}
        </p>

        {opponents.length > 0 ? (
          <div
            className={cn('uod-opponents', `uod-opponents--n${Math.min(opponents.length, 5)}`)}
            aria-label="พื้นที่เล่นของคู่แข่ง"
          >
            {opponents.map((opp) => (
              <div key={opp.id} className="uod-opp">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="font-medium">{opp.name}</span>
                  <span className="text-xs text-[var(--text-muted)]">
                    ≈ {opp.projectedScore} · ทิ้ง {opp.discardCount}
                  </span>
                </div>
                <div className="uod-opp-cols" data-uod-columns={opp.id}>
                  <UpOrDownColumns
                    columns={opp.columns}
                    discardCount={opp.discardCount}
                    pendingCard={null}
                    legalColumnIndices={[]}
                    canStartNew={false}
                    mustDiscard={false}
                    interactive={false}
                    compact
                    onPlace={() => {}}
                    onStart={() => {}}
                    onDiscardColumn={() => {}}
                  />
                </div>
              </div>
            ))}
          </div>
        ) : null}

        <div className="uod-display-block">
          <p className="mb-2 text-xs font-medium text-[var(--text-muted)]">
            วงแสดง · กองจั่วคว่ำ {view.faceDownCount} / หงาย {view.faceUpCount}
          </p>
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
        </div>

        {canPlace && view.pendingCard != null ? (
          <div className="uod-pending">
            <UpOrDownCardFace n={view.pendingCard} />
            <div>
              <div className="text-sm font-medium">ใบที่เก็บ: {view.pendingCard}</div>
              <div className="text-xs text-[var(--text-muted)]">
                เลือกคอลัมน์ที่ไฮไลต์ เปิดคอลัมน์ใหม่ หรือกด «ทิ้งคอลัมน์»
              </div>
            </div>
          </div>
        ) : null}

        {me ? (
          <div className="uod-me" data-uod-my-columns data-uod-columns={myId}>
            <p className="mb-2 text-center text-xs font-medium text-[var(--text-muted)] sm:text-left">
              คอลัมน์ของคุณ · ≈ {me.projectedScore} แต้ม
            </p>
            <UpOrDownColumns
              columns={me.columns}
              discardCount={me.discardCount}
              pendingCard={canPlace ? view.pendingCard : null}
              legalColumnIndices={canPlace ? view.legalColumnIndices : []}
              canStartNew={canPlace && view.canStartNewColumn}
              mustDiscard={canPlace && view.mustDiscardColumn}
              interactive={canPlace}
              onPlace={(columnIndex) => send({ type: 'place-column', columnIndex })}
              onStart={() => send({ type: 'start-column' })}
              onDiscardColumn={(columnIndex) => send({ type: 'discard-column', columnIndex })}
            />
          </div>
        ) : null}
      </section>

      {showHand ? (
        <>
          <div
            className="uod-hand-clearance"
            style={{
              ['--uod-hand-reserve' as string]: `${PLAYER_HAND_DOCK_RESERVE_PX + HAND_CLEARANCE_PX}px`,
            }}
            aria-hidden
          />
          <PlayerHand
            {...handOrder}
            cards={view.myHand}
            getCardId={(n: number) => String(n)}
            dragMode="reorder"
            dockPeek={false}
            selectedIds={[]}
            onSelectToggle={
              canPlay
                ? (id) => {
                    const card = Number(id);
                    if (view.myHand.includes(card)) send({ type: 'play-card', card });
                  }
                : undefined
            }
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
