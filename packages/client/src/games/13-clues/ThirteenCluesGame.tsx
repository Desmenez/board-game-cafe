import { useEffect, useMemo, useState } from 'react';
import type { ThirteenCluesAction, ThirteenCluesCardDef, ThirteenCluesPlayerView } from 'shared';
import { GameSoundButton } from '../../components/game-motion/GameSoundButton';
import { GameOverModal, GamePlayHeader, GameShell } from '../../components/game-shell';
import { PlayerStatusRail } from '../../components/player-status';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import { cn } from '../../utils/cn';
import { TC_TITLE } from './art';
import { DEFAULT_THIRTEEN_CLUES_LAYOUT, MOBILE_THIRTEEN_CLUES_LAYOUT } from './boardLayout';
import { ThirteenCluesActionPanel } from './components/ThirteenCluesActionPanel';
import { ThirteenCluesBoard } from './components/ThirteenCluesBoard';
import { ThirteenCluesCardZoom } from './components/ThirteenCluesCardFace';
import { ThirteenCluesCasebook } from './components/ThirteenCluesCasebook';
import { ThirteenCluesGameOverBody } from './components/ThirteenCluesGameOverBody';
import { ThirteenCluesLog } from './components/ThirteenCluesLog';
import { ThirteenCluesMysterySelect } from './components/ThirteenCluesMysterySelect';
import { buildThirteenCluesRosterSeats } from './components/thirteenCluesRosterSeats';
import { useThirteenCluesMotion } from './useThirteenCluesMotion';
import './13-clues.css';

type Props = {
  gameState: ThirteenCluesPlayerView;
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

export function ThirteenCluesGame({ gameState, myId, sendAction, onLeave, onRestart }: Props) {
  const view = gameState;
  const narrow = useIsNarrow();
  const layout = narrow ? MOBILE_THIRTEEN_CLUES_LAYOUT : DEFAULT_THIRTEEN_CLUES_LAYOUT;
  const [zoomCard, setZoomCard] = useState<ThirteenCluesCardDef | null>(null);

  const isGameOver = view.phase === 'game_over';
  const selecting = view.phase === 'mystery_selection';
  const isMyTurn = view.phase === 'playing' && view.currentPlayerId === myId && view.canAct;

  useYourTurnToast(view.canAct && !isGameOver, !isGameOver);

  const motion = useThirteenCluesMotion(view, myId);
  const rosterSeats = useMemo(() => buildThirteenCluesRosterSeats(view), [view]);
  const activePlayer = view.players.find((p) => p.id === view.currentPlayerId);
  const iWon = Boolean(view.result?.winners.includes(myId));
  const send = (action: ThirteenCluesAction) => sendAction(action);

  const hidden = view.you.hiddenCards;
  const casebookKey = `13-clues.casebook.${myId}.${view.playerOrder.join('-')}.${
    hidden ? `${hidden.left.id}+${hidden.right.id}` : 'pending'
  }`;

  const stepHint = (() => {
    if (isGameOver) return 'คดีจบแล้ว';
    if (selecting) {
      return view.players.find((p) => p.id === myId)?.mysterySubmitted
        ? 'รอผู้เล่นคนอื่นเลือกปริศนา…'
        : 'เลือกปริศนา 3 ใบจากการ์ดที่ได้รับ';
    }
    if (!isMyTurn) return `รอ ${activePlayer?.name ?? '…'} สอบสวน…`;
    return view.turnStep === 'steal_glass'
      ? 'แว่นขยายหมด — ขโมยจากผู้เล่นอื่นก่อน'
      : 'ตาของคุณ — ถามพยาน แอบดูผู้ให้ข้อมูล หรือกล่าวหา';
  })();

  const modeLabel = view.isTwoPlayer
    ? '2 คน'
    : view.topSecretVariant
      ? `${view.playerCount} คน · Top Secret`
      : `${view.playerCount} คน`;

  return (
    <GameShell className="tc-page">
      <GamePlayHeader
        title={TC_TITLE}
        subtitle={<span>สืบหาปริศนาของตัวเอง · {modeLabel}</span>}
        onLeave={onLeave}
        onRestart={onRestart}
        leaveLabel={isGameOver ? 'full' : 'short'}
        trailing={
          <span
            className="block max-w-full truncate text-sm text-[var(--text-muted)]"
            title={view.lastEvent}
          >
            {view.lastEvent}
          </span>
        }
      />

      <PlayerStatusRail
        ref={motion.ref}
        myId={myId}
        ariaLabel="สถานะผู้เล่น 13 Clues"
        seats={rosterSeats}
        storageKey="13-clues.rail"
        headerActions={<GameSoundButton sound={motion.sound} mute={motion.mute} />}
        meta={
          <span>
            {isGameOver
              ? 'จบเกม'
              : selecting
                ? 'เลือกปริศนา'
                : `ตา: ${activePlayer?.name ?? '—'}${view.turnStep === 'steal_glass' ? ' · ขโมยแว่น' : ''}`}
          </span>
        }
      />

      <p className={cn('tc-hint', isMyTurn && 'tc-hint--active')} aria-live="polite">
        {stepHint}
      </p>

      <div className="tc-layout">
        <div className="tc-col tc-col--main">
          {selecting ? <ThirteenCluesMysterySelect view={view} onSubmit={send} /> : null}
          <ThirteenCluesBoard view={view} layout={layout} onZoom={setZoomCard} />
          {view.phase === 'playing' ? (
            <ThirteenCluesActionPanel view={view} onAction={send} />
          ) : null}
        </div>
        <div className="tc-col tc-col--side">
          {!selecting ? (
            <ThirteenCluesCasebook
              storageKey={casebookKey}
              removedSuits={view.removedSuits}
              activeCardIds={view.activeCardIds}
              visibleCardIds={view.you.visibleCardIds}
              finished={isGameOver}
            />
          ) : null}
          <ThirteenCluesLog log={view.log} players={view.players} myId={myId} />
        </div>
      </div>

      <ThirteenCluesCardZoom card={zoomCard} onClose={() => setZoomCard(null)} />

      {isGameOver ? (
        <GameOverModal
          titleId="tc-game-over"
          gameId="13-clues"
          onLeave={onLeave}
          onRestart={onRestart}
          tone={iWon ? 'win' : 'lose'}
          panelClassName="tc-over-modal"
        >
          <ThirteenCluesGameOverBody view={view} myId={myId} />
        </GameOverModal>
      ) : null}
    </GameShell>
  );
}
