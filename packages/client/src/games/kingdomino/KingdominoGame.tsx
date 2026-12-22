import { useEffect, useMemo, useState } from 'react';
import { RotateCw } from 'lucide-react';
import { type KingdominoAction, type KingdominoPlayerView } from 'shared';
import { GameSoundButton } from '../../components/game-motion/GameSoundButton';
import { GameOverModal, GamePlayHeader, GameShell } from '../../components/game-shell';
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
import {
  defaultLegalPlacement,
  isLegalPreview,
  nudgePreview,
  rotatePreviewAt,
  type KingdominoPreview,
} from './placement';
import { useKingdominoMotion } from './useKingdominoMotion';
import './kingdomino.css';

type Props = {
  gameState: KingdominoPlayerView;
  myId: string;
  sendAction: (action: unknown) => void;
  onLeave: () => void;
  onRestart?: () => void;
};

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

  const canPlace = awaitingMe && view.phase === 'place' && !view.mustDiscard;
  const [preview, setPreview] = useState<KingdominoPreview | null>(null);
  const previewLegal = isLegalPreview(preview, view.legalPlacements);

  useEffect(() => {
    if (!canPlace) {
      setPreview(null);
      return;
    }
    setPreview(defaultLegalPlacement(view.legalPlacements));
  }, [canPlace, view.activeKingId, view.pendingDominoNumber, view.legalPlacements]);

  const rotatePreview = (pivotX?: number, pivotY?: number) => {
    setPreview((prev) => (prev ? rotatePreviewAt(prev, pivotX, pivotY) : prev));
  };

  const confirmPlace = () => {
    if (!preview || !canPlace || !previewLegal) return;
    sendAction({
      type: 'place-domino',
      x: preview.x,
      y: preview.y,
      orientation: preview.orientation,
    } satisfies KingdominoAction);
    setPreview(null);
  };

  useEffect(() => {
    if (!canPlace) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        setPreview((prev) => (prev ? rotatePreviewAt(prev) : prev));
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        if (!preview || !canPlace || !isLegalPreview(preview, view.legalPlacements)) return;
        sendAction({
          type: 'place-domino',
          x: preview.x,
          y: preview.y,
          orientation: preview.orientation,
        } satisfies KingdominoAction);
        setPreview(null);
        return;
      }
      const delta =
        e.key === 'ArrowLeft'
          ? ([-1, 0] as const)
          : e.key === 'ArrowRight'
            ? ([1, 0] as const)
            : e.key === 'ArrowUp'
              ? ([0, -1] as const)
              : e.key === 'ArrowDown'
                ? ([0, 1] as const)
                : null;
      if (!delta) return;
      e.preventDefault();
      setPreview((prev) => (prev ? nudgePreview(prev, delta[0], delta[1]) : prev));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [canPlace, preview, sendAction, view.legalPlacements]);

  const send = (action: KingdominoAction) => sendAction(action);

  const iWon = Boolean(view.result?.winners.includes(myId));
  const winners = new Set(view.result?.winners ?? []);

  const pickLine = view.firstRoundPick ? view.currentLine : view.nextLine;
  const canPick = awaitingMe && view.phase === 'pick';

  const placeControls = canPlace ? (
    <div className="flex flex-col gap-2">
      <p className="m-0 text-xs text-[var(--text-muted)]">
        แตะช่องเพื่อวางจุดหมุน · แตะโดมิโนเพื่อหมุนรอบช่องนั้น · ลากเพื่อย้าย
      </p>
      {preview && !previewLegal ? (
        <p className="m-0 text-xs text-[#fca5a5]">วางตรงนี้ไม่ได้ หรือทับช่องอื่นอยู่</p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="secondary"
          disabled={!preview}
          onClick={() => rotatePreview()}
        >
          <RotateCw size={16} /> หมุน (R)
        </Button>
        <Button type="button" disabled={!previewLegal} onClick={confirmPlace}>
          ยืนยันการวาง
        </Button>
      </div>
    </div>
  ) : null;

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
        <div className="min-w-0 w-full max-w-xl space-y-3" data-kd-kingdoms>
          <div className="kd-kingdoms-grid">
            {kingdomsOrdered.map((p) => (
              <div key={p.id} className="space-y-2">
                <KingdominoKingdomGrid
                  playerId={p.id}
                  name={p.name}
                  color={p.color}
                  kingdom={p.kingdom}
                  gridSize={view.gridSize}
                  layout={DEFAULT_KINGDOMINO_LAYOUT}
                  highlightMine={p.id === myId}
                  interactive={canPlace && p.id === myId}
                  legalPlacements={p.id === myId ? view.legalPlacements : []}
                  pendingDominoNumber={p.id === myId ? view.pendingDominoNumber : null}
                  preview={p.id === myId ? preview : null}
                  previewInvalid={p.id === myId && Boolean(preview) && !previewLegal}
                  onPreviewChange={p.id === myId ? setPreview : undefined}
                  onRotatePreview={p.id === myId ? rotatePreview : undefined}
                />
                {p.id === myId ? placeControls : null}
              </div>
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
                placeControls
              )}
            </section>
          ) : null}

          <KingdominoDraftLine
            title={view.firstRoundPick ? 'แถวปัจจุบัน (เลือก)' : 'แถวปัจจุบัน (รอวาง)'}
            line={view.currentLine}
            kings={view.kings}
            myId={myId}
            interactive={canPick && view.firstRoundPick}
            emptyMeansPlaced={!view.firstRoundPick}
            activeKingId={view.activeKingId}
            onPick={(i) => send({ type: 'pick-domino', lineIndex: i })}
            discardedNumber={view.lastDiscardedDomino}
          />

          <KingdominoDraftLine
            title="แถวถัดไป"
            line={view.nextLine}
            kings={view.kings}
            myId={myId}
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
