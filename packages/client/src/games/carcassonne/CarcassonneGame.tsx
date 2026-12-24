import { useEffect, useMemo, useState } from 'react';
import { RotateCw } from 'lucide-react';
import type {
  CarcassonneAction,
  CarcassonneLegalMeepleSlot,
  CarcassonnePlayerView,
  CarcassonneRotation,
} from 'shared';
import { GameSoundButton } from '../../components/game-motion/GameSoundButton';
import { GameOverModal, GamePlayHeader, GameShell } from '../../components/game-shell';
import { PlayerStatusRail } from '../../components/player-status';
import { Button } from '../../components/ui';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import { CarcassonneMeeple } from './art/CarcassonneMeeple';
import { CarcassonneTileFace } from './art/CarcassonneTileFace';
import { DEFAULT_CARCASSONNE_LAYOUT } from './boardLayout';
import { CarcassonneBoard } from './components/CarcassonneBoard';
import { useCarcassonneMotion } from './useCarcassonneMotion';
import './carcassonne.css';

type Props = {
  gameState: CarcassonnePlayerView;
  myId: string;
  sendAction: (action: unknown) => void;
  onLeave: () => void;
  onRestart?: () => void;
  layout?: typeof DEFAULT_CARCASSONNE_LAYOUT;
};

const COLOR_LABEL: Record<string, string> = {
  yellow: 'เหลือง',
  red: 'แดง',
  green: 'เขียว',
  blue: 'น้ำเงิน',
  black: 'ดำ',
};

function phaseSubtitle(view: CarcassonnePlayerView): string {
  if (view.phase === 'game_over') return 'เกมจบแล้ว';
  const name = view.players.find((p) => p.id === view.currentPlayerId)?.name ?? '…';
  if (view.phase === 'placing_tile') return `${name} วางไทล์`;
  return `${name} วางมีเปิล (หรือข้าม)`;
}

export function CarcassonneGame({
  gameState,
  myId,
  sendAction,
  onLeave,
  onRestart,
  layout = DEFAULT_CARCASSONNE_LAYOUT,
}: Props) {
  const view = gameState;
  const awaitingMe = view.isAwaitingMe && view.phase !== 'game_over';
  useYourTurnToast(awaitingMe, view.phase !== 'game_over');
  const motion = useCarcassonneMotion(view);

  const canPlaceTile = awaitingMe && view.phase === 'placing_tile' && Boolean(view.drawnTile);
  const canPlaceMeeple = awaitingMe && view.phase === 'placing_meeple';

  const [rotation, setRotation] = useState<CarcassonneRotation>(0);
  const [previewCell, setPreviewCell] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    setRotation(0);
    setPreviewCell(null);
  }, [view.drawnTile?.id, view.phase, view.currentPlayerId]);

  const rotationsAtCell = useMemo(() => {
    if (!previewCell) return [] as CarcassonneRotation[];
    return view.legalTilePlacements
      .filter((p) => p.x === previewCell.x && p.y === previewCell.y)
      .map((p) => p.rotation);
  }, [previewCell, view.legalTilePlacements]);

  useEffect(() => {
    if (!previewCell) return;
    if (rotationsAtCell.length === 0) {
      setPreviewCell(null);
      return;
    }
    if (!rotationsAtCell.includes(rotation)) {
      setRotation(rotationsAtCell[0]!);
    }
  }, [previewCell, rotationsAtCell, rotation]);

  const preview =
    canPlaceTile && view.drawnTile && previewCell
      ? {
          x: previewCell.x,
          y: previewCell.y,
          rotation,
          letter: view.drawnTile.letter,
          artKey: view.drawnTile.artKey,
        }
      : null;

  const previewLegal = Boolean(
    preview &&
    view.legalTilePlacements.some(
      (p) => p.x === preview.x && p.y === preview.y && p.rotation === preview.rotation,
    ),
  );

  const rotate = () => {
    if (!previewCell || rotationsAtCell.length === 0) {
      setRotation((r) => ((r + 1) % 4) as CarcassonneRotation);
      return;
    }
    const idx = rotationsAtCell.indexOf(rotation);
    const next = rotationsAtCell[(idx + 1) % rotationsAtCell.length]!;
    setRotation(next);
  };

  const confirmTile = () => {
    if (!preview || !previewLegal) return;
    sendAction({
      type: 'place_tile',
      x: preview.x,
      y: preview.y,
      rotation: preview.rotation,
    } satisfies CarcassonneAction);
  };

  const placeMeeple = (slot: CarcassonneLegalMeepleSlot) => {
    sendAction({
      type: 'place_meeple',
      kind: slot.kind,
      featureIndex: slot.featureIndex,
    } satisfies CarcassonneAction);
  };

  useEffect(() => {
    if (!canPlaceTile) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        rotate();
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        confirmTile();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- rotate/confirm close over latest
  }, [canPlaceTile, preview, previewLegal, rotationsAtCell, rotation]);

  const me = view.players.find((p) => p.id === myId);
  const iWon = Boolean(view.result?.winners.includes(myId));
  const winners = new Set(view.result?.winners ?? []);

  return (
    <GameShell className="cc-page">
      <GamePlayHeader
        title="Carcassonne"
        subtitle={
          <span className="inline-flex flex-wrap items-center gap-2">
            <span>{phaseSubtitle(view)}</span>
            <span className="text-xs opacity-70">กองเหลือ {view.drawPileCount} แผ่น</span>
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
        ariaLabel="สถานะผู้เล่น Carcassonne"
        storageKey="carcassonne.rail"
        headerActions={<GameSoundButton sound={motion.sound} mute={motion.mute} />}
        meta={
          <span>
            ทิ้งแล้ว {view.discardedCount} แผ่น
            {me ? ` · มีเปิลคุณ ${me.meeplesInSupply}` : ''}
          </span>
        }
        seats={view.players.map((p) => ({
          id: p.id,
          name: p.name,
          active: p.id === view.currentPlayerId,
          status: (
            <span className="inline-flex items-center gap-1.5">
              <CarcassonneMeeple color={p.color} className="h-5 w-4" title={COLOR_LABEL[p.color]} />
              <span className="tabular-nums">{p.score} แต้ม</span>
              <span className="opacity-70">·{p.meeplesInSupply}</span>
            </span>
          ),
          compact: <span className="tabular-nums">{p.score}</span>,
        }))}
      />

      <div className="cc-layout flex flex-col gap-3 lg:flex-row lg:items-start">
        <div className="min-w-0 flex-1 space-y-3">
          <CarcassonneBoard
            board={view.board}
            layout={layout}
            legalPlacements={canPlaceTile ? view.legalTilePlacements : []}
            preview={preview}
            lastPlacedTileId={view.lastPlacedTileId}
            meepleSlots={canPlaceMeeple ? view.legalMeepleSlots : []}
            interactive={canPlaceTile}
            onSelectCell={(x, y) => setPreviewCell({ x, y })}
            onSelectMeepleSlot={placeMeeple}
          />
        </div>

        <aside className="flex w-full shrink-0 flex-col gap-3 lg:sticky lg:top-4 lg:w-64">
          <div className="card space-y-3 p-3" data-cc-drawn>
            <h2 className="m-0 text-sm font-semibold">ไทล์ในมือ</h2>
            {view.drawnTile ? (
              <div className="mx-auto aspect-square w-28 overflow-hidden rounded-md shadow">
                <CarcassonneTileFace
                  letter={view.drawnTile.letter}
                  artKey={view.drawnTile.artKey}
                  rotation={canPlaceTile ? rotation : 0}
                  className="h-full w-full"
                />
              </div>
            ) : (
              <p className="m-0 text-xs text-[var(--text-muted)]">ยังไม่มีไทล์จั่ว</p>
            )}
            <p className="m-0 text-xs text-[var(--text-muted)]">
              กองคว่ำ {view.drawPileCount} แผ่น (ซ่อนหน้า)
            </p>

            {canPlaceTile ? (
              <div className="flex flex-col gap-2">
                <p className="m-0 text-xs text-[var(--text-muted)]">
                  แตะช่องว่างที่ไฮไลต์ · หมุนให้ขอบตรง · ยืนยัน
                </p>
                {!previewLegal && previewCell ? (
                  <p className="m-0 text-xs text-[#fca5a5]">มุมนี้วางไม่ได้ ลองหมุน</p>
                ) : null}
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="secondary" onClick={rotate}>
                    <RotateCw size={16} /> หมุน (R)
                  </Button>
                  <Button type="button" disabled={!previewLegal} onClick={confirmTile}>
                    ยืนยันการวาง
                  </Button>
                </div>
              </div>
            ) : null}

            {canPlaceMeeple ? (
              <div className="flex flex-col gap-2">
                <p className="m-0 text-xs text-[var(--text-muted)]">
                  แตะจุดบนไทล์ที่เพิ่งวางเพื่อวางมีเปิล หรือข้าม
                </p>
                {view.legalMeepleSlots.length === 0 ? (
                  <p className="m-0 text-xs text-[var(--text-muted)]">ไม่มีช่องว่างให้วาง</p>
                ) : null}
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => sendAction({ type: 'skip_meeple' })}
                >
                  ข้าม (ไม่วางมีเปิล)
                </Button>
              </div>
            ) : null}
          </div>

          {view.lastScoreEvents.length > 0 ? (
            <div className="card space-y-2 p-3">
              <h2 className="m-0 text-sm font-semibold">คะแนนล่าสุด</h2>
              <ul className="m-0 list-none space-y-1 p-0 text-xs">
                {view.lastScoreEvents.map((e) => {
                  const names = e.playerIds
                    .map((id) => view.players.find((p) => p.id === id)?.name ?? id)
                    .join(', ');
                  const kindTh =
                    e.kind === 'city'
                      ? 'เมือง'
                      : e.kind === 'road'
                        ? 'ถนน'
                        : e.kind === 'cloister'
                          ? 'อาราม'
                          : 'ทุ่ง';
                  return (
                    <li key={e.id}>
                      {kindTh}: {names || '—'} +{e.points}
                      {e.endGame ? ' (จบเกม)' : ''}
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}
        </aside>
      </div>

      {view.phase === 'game_over' && view.result ? (
        <GameOverModal
          titleId="cc-game-over-title"
          gameId="carcassonne"
          tone={iWon ? 'win' : 'lose'}
          onLeave={onLeave}
          onRestart={onRestart}
        >
          <h2 id="cc-game-over-title" className="font-display text-xl font-extrabold">
            {iWon ? 'คุณชนะ!' : 'เกมจบแล้ว'}
          </h2>
          <p className="mb-3 text-sm text-[var(--text-muted)]">{view.result.reason}</p>
          <ol className="m-0 list-none space-y-2 p-0">
            {[...view.players]
              .sort((a, b) => b.score - a.score)
              .map((p, i) => (
                <li
                  key={p.id}
                  className={`flex items-center justify-between gap-2 rounded-md px-2 py-1.5 ${
                    winners.has(p.id)
                      ? 'bg-[color-mix(in_oklab,var(--accent)_20%,transparent)]'
                      : ''
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <span className="tabular-nums opacity-60">{i + 1}.</span>
                    <CarcassonneMeeple color={p.color} className="h-6 w-5" />
                    <span>
                      {p.name}
                      {p.id === myId ? ' (คุณ)' : ''}
                    </span>
                  </span>
                  <span className="tabular-nums font-semibold">{p.score}</span>
                </li>
              ))}
          </ol>
        </GameOverModal>
      ) : null}
    </GameShell>
  );
}
