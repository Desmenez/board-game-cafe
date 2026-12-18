import { useEffect, useMemo, useState } from 'react';
import { RotateCw } from 'lucide-react';
import type { KingdominoAction, KingdominoOrientation, KingdominoPlayerView } from 'shared';
import { GameSoundButton } from '../../components/game-motion/GameSoundButton';
import {
  GameHistoryDisclosure,
  GameOverModal,
  GamePlayHeader,
  GameShell,
} from '../../components/game-shell';
import { PlayerRosterStrip } from '../../components/player-roster';
import { PlayerStatusRail } from '../../components/player-status';
import { Button } from '../../components/ui';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import { KingdominoDraftLine } from './components/KingdominoDraftLine';
import { KingdominoDomino } from './components/KingdominoDomino';
import { KingdominoGameOverBody } from './components/KingdominoGameOverBody';
import { KingdominoKingdomGrid } from './components/KingdominoKingdomGrid';
import { KingdominoScorePanel } from './components/KingdominoScorePanel';
import { buildKingdominoRosterSeats } from './components/kingdominoRosterSeats';
import { DEFAULT_KINGDOMINO_LAYOUT } from './boardLayout';
import { useKingdominoMotion } from './useKingdominoMotion';
import './kingdomino.css';

type Props = {
  gameState: KingdominoPlayerView;
  myId: string;
  sendAction: (action: unknown) => void;
  onLeave: () => void;
  onRestart?: () => void;
};

const ORIENTATIONS: KingdominoOrientation[] = [0, 90, 180, 270];

function phaseSubtitle(view: KingdominoPlayerView): string {
  if (view.phase === 'game_over') return 'เกมจบแล้ว';
  const active = view.players.find((p) => p.id === view.activePlayerId);
  const name = active?.name ?? '…';
  if (view.phase === 'pick') return `${name} เลือกโดมิโน`;
  if (view.mustDiscard) return `${name} ต้องทิ้งโดมิโน (วางไม่ได้)`;
  return `${name} วางโดมิโน`;
}

export function KingdominoGame({ gameState, myId, sendAction, onLeave, onRestart }: Props) {
  const view = gameState;
  const awaitingMe = view.isAwaitingMe && view.phase !== 'game_over';
  useYourTurnToast(awaitingMe, view.phase !== 'game_over');

  const motion = useKingdominoMotion(view);
  const rosterSeats = useMemo(() => buildKingdominoRosterSeats(view), [view]);
  const me = view.players.find((p) => p.id === myId);
  const kingdomsOrdered = useMemo(() => {
    const mine = view.players.find((p) => p.id === myId);
    const others = view.players.filter((p) => p.id !== myId);
    return mine ? [mine, ...others] : view.players;
  }, [view.players, myId]);

  const [preview, setPreview] = useState<{
    x: number;
    y: number;
    orientation: KingdominoOrientation;
  } | null>(null);

  useEffect(() => {
    setPreview(null);
  }, [view.phase, view.activeKingId, view.pendingDominoNumber]);

  useEffect(() => {
    if (!awaitingMe || view.phase !== 'place' || view.mustDiscard) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'r' && e.key !== 'R') return;
      e.preventDefault();
      setPreview((prev) => {
        if (!prev) return prev;
        const idx = ORIENTATIONS.indexOf(prev.orientation);
        const next = ORIENTATIONS[(idx + 1) % ORIENTATIONS.length]!;
        const match = view.legalPlacements.find(
          (p) => p.x === prev.x && p.y === prev.y && p.orientation === next,
        );
        if (match) return match;
        const any = view.legalPlacements.find((p) => p.x === prev.x && p.y === prev.y);
        return any ?? prev;
      });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [awaitingMe, view.phase, view.mustDiscard, view.legalPlacements]);

  const send = (action: KingdominoAction) => sendAction(action);

  const onCellClick = (x: number, y: number) => {
    if (!awaitingMe || view.phase !== 'place' || view.mustDiscard) return;
    const atCell = view.legalPlacements.filter((p) => {
      // Accept click on either half of a legal placement
      const cells = [
        [p.x, p.y],
        p.orientation === 0
          ? [p.x + 1, p.y]
          : p.orientation === 90
            ? [p.x, p.y + 1]
            : p.orientation === 180
              ? [p.x - 1, p.y]
              : [p.x, p.y - 1],
      ];
      return cells.some(([cx, cy]) => cx === x && cy === y);
    });
    if (atCell.length === 0) return;
    const preferred =
      atCell.find((p) => p.x === x && p.y === y) ??
      atCell.find((p) => p.orientation === preview?.orientation) ??
      atCell[0]!;
    setPreview(preferred);
  };

  const rotatePreview = () => {
    if (!preview) return;
    const idx = ORIENTATIONS.indexOf(preview.orientation);
    for (let i = 1; i <= 4; i += 1) {
      const next = ORIENTATIONS[(idx + i) % ORIENTATIONS.length]!;
      const match = view.legalPlacements.find(
        (p) => p.x === preview.x && p.y === preview.y && p.orientation === next,
      );
      if (match) {
        setPreview(match);
        return;
      }
    }
    // Try any other orientation that covers a clicked-adjacent legal spot
    const others = view.legalPlacements.filter(
      (p) => !(p.x === preview.x && p.y === preview.y && p.orientation === preview.orientation),
    );
    if (others[0]) setPreview(others[0]);
  };

  const confirmPlace = () => {
    if (!preview || !awaitingMe) return;
    send({
      type: 'place-domino',
      x: preview.x,
      y: preview.y,
      orientation: preview.orientation,
    });
    setPreview(null);
  };

  const iWon = Boolean(view.result?.winners.includes(myId));
  const winners = new Set(view.result?.winners ?? []);

  const pickLine = view.firstRoundPick ? view.currentLine : view.nextLine;
  const canPick = awaitingMe && view.phase === 'pick';

  return (
    <GameShell className="kd-page">
      <GamePlayHeader
        title="Kingdomino"
        subtitle={
          <span className="inline-flex flex-wrap items-center gap-2">
            <span>{phaseSubtitle(view)}</span>
            <span className="text-xs opacity-70">
              รอบ {view.round}/{view.roundsTotal}
              {view.gridSize === 7 ? ' · Mighty Duel 7×7' : ' · 5×5'}
            </span>
          </span>
        }
        onLeave={onLeave}
        onRestart={onRestart}
        trailing={
          view.lastEvent ? (
            <p className="mt-1 line-clamp-2 text-xs opacity-70">{view.lastEvent}</p>
          ) : null
        }
      />

      <PlayerStatusRail
        ref={motion.ref}
        myId={myId}
        ariaLabel="สถานะผู้เล่น Kingdomino"
        seats={rosterSeats}
        storageKey="kingdomino.rail"
        headerActions={<GameSoundButton sound={motion.sound} mute={motion.mute} />}
        meta={
          <span>
            กองเหลือ {view.drawPileCount} ใบ
            {view.middleKingdom ? ' · MK' : ''}
            {view.harmony ? ' · Harmony' : ''}
          </span>
        }
      />

      <div className="kd-layout flex flex-col gap-3 md:flex-row md:items-start">
        <div className="min-w-0 flex-1 space-y-3" data-kd-kingdoms>
          <GameHistoryDisclosure
            title={`ผู้เล่น · ${view.players.length} คน`}
            defaultOpen
            className="sticky top-4 z-20"
          >
            <PlayerRosterStrip
              className="kd-roster"
              seats={rosterSeats}
              myId={myId}
              layout="grid"
              loop={false}
              ariaLabel="รายชื่อผู้เล่น Kingdomino"
            />
          </GameHistoryDisclosure>

          <div className="kd-kingdoms-grid">
            {kingdomsOrdered.map((p) => (
              <KingdominoKingdomGrid
                key={p.id}
                playerId={p.id}
                name={p.name}
                color={p.color}
                kingdom={p.kingdom}
                gridSize={view.gridSize}
                layout={DEFAULT_KINGDOMINO_LAYOUT}
                highlightMine={p.id === myId}
                interactive={
                  awaitingMe && view.phase === 'place' && p.id === myId && !view.mustDiscard
                }
                legalPlacements={p.id === myId ? view.legalPlacements : []}
                pendingDominoNumber={p.id === myId ? view.pendingDominoNumber : null}
                preview={p.id === myId ? preview : null}
                onCellClick={p.id === myId ? onCellClick : undefined}
              />
            ))}
          </div>
        </div>

        <aside className="kd-side flex w-full shrink-0 flex-col gap-3 md:sticky md:top-4 md:w-72 lg:w-80 xl:w-96">
          {view.phase === 'place' && view.pendingDominoNumber != null && awaitingMe ? (
            <section className="card space-y-2 p-3">
              <h3 className="m-0 text-sm font-semibold">โดมิโนที่ต้องวาง</h3>
              <KingdominoDomino number={view.pendingDominoNumber} className="kd-pending-domino" />
              {view.mustDiscard ? (
                <Button
                  type="button"
                  variant="danger"
                  onClick={() => send({ type: 'discard-domino' })}
                >
                  ทิ้งโดมิโน (วางไม่ได้)
                </Button>
              ) : (
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={!preview}
                    onClick={rotatePreview}
                  >
                    <RotateCw size={16} /> หมุน (R)
                  </Button>
                  <Button type="button" disabled={!preview} onClick={confirmPlace}>
                    ยืนยันการวาง
                  </Button>
                </div>
              )}
            </section>
          ) : null}

          <KingdominoDraftLine
            title={view.firstRoundPick ? 'แถวปัจจุบัน (เลือก)' : 'แถวปัจจุบัน (รอวาง)'}
            line={view.currentLine}
            kings={view.kings}
            interactive={canPick && view.firstRoundPick}
            activeKingId={view.activeKingId}
            onPick={(i) => send({ type: 'pick-domino', lineIndex: i })}
            discardedNumber={view.lastDiscardedDomino}
          />

          <KingdominoDraftLine
            title="แถวถัดไป"
            line={view.nextLine}
            kings={view.kings}
            interactive={canPick && !view.firstRoundPick}
            activeKingId={view.activeKingId}
            onPick={(i) => send({ type: 'pick-domino', lineIndex: i })}
            discardedNumber={view.lastDiscardedDomino}
          />

          {me ? (
            <section className="card p-3">
              <KingdominoScorePanel score={me.scoreLive} />
            </section>
          ) : null}

          {pickLine && canPick ? (
            <p className="m-0 text-xs text-[var(--text-muted)]">แตะโดมิโนว่างในแถวเพื่อจอง</p>
          ) : null}
        </aside>
      </div>

      {view.phase === 'game_over' && view.scores ? (
        <GameOverModal
          titleId="kd-game-over-title"
          gameId="kingdomino"
          tone={iWon ? 'win' : 'lose'}
          onLeave={onLeave}
          onRestart={onRestart}
        >
          <h2 id="kd-game-over-title" className="font-display text-xl font-extrabold">
            {iWon ? 'คุณชนะ!' : 'เกมจบแล้ว'}
          </h2>
          <p className="mb-3 text-sm text-[var(--text-muted)]">{view.result?.reason}</p>
          <KingdominoGameOverBody scores={view.scores} winners={winners} myId={myId} />
        </GameOverModal>
      ) : null}
    </GameShell>
  );
}
