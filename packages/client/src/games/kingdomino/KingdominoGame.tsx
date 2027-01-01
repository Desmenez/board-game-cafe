import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { RotateCw, Volume2, VolumeX } from 'lucide-react';
import { type KingdominoAction, type KingdominoPlayerView } from 'shared';
import {
  ActionBar,
  GameTable,
  GameTopBar,
  Notice,
  Standings,
  TurnBanner,
  flyAnchor,
  type StandingsRow,
  type TurnBannerTone,
  TurnSteps,
} from '../../components/game-kit';
import { GameOverModal } from '../../components/game-shell';
import { Button } from '../../components/ui';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import { kingdominoDominoUrls } from './art';
import { DEFAULT_KINGDOMINO_LAYOUT } from './boardLayout';
import { KdSeats, type KdSeatInfo } from './components/KdSeats';
import { KingdominoDomino } from './components/KingdominoDomino';
import { KingdominoDraftLine } from './components/KingdominoDraftLine';
import { KingdominoKingdomGrid } from './components/KingdominoKingdomGrid';
import { KingdominoScorePanel } from './components/KingdominoScorePanel';
import { KINGDOMINO_COLOR_HEX, KINGDOMINO_COLOR_LABEL_TH, kdAnchor } from './labels';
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

const GAME_OVER_TITLE_ID = 'kd-game-over-title';
const DISCARD_NOTICE_MS = 7000;

export function KingdominoGame({ gameState, myId, sendAction, onLeave, onRestart }: Props) {
  const view = gameState;
  const gameOver = view.phase === 'game_over';
  const awaitingMe = view.isAwaitingMe && !gameOver;
  useYourTurnToast(awaitingMe, !gameOver);

  const motion = useKingdominoMotion(view);
  const send = (action: KingdominoAction) => sendAction(action);

  const me = view.players.find((p) => p.id === myId);
  const active = view.players.find((p) => p.id === view.activePlayerId);
  const activeName = active?.name ?? 'ผู้เล่น';
  const placing = awaitingMe && view.phase === 'place';
  const canPlace = placing && !view.mustDiscard;
  const canPick = awaitingMe && view.phase === 'pick';

  // ── The domino being positioned ──
  // A preview belongs to one domino of one king; a new one starts on a legal spot.
  const previewKey = `${view.activeKingId}:${view.pendingDominoNumber}`;
  const [draft, setDraft] = useState<{ key: string; preview: KingdominoPreview | null } | null>(
    null,
  );
  const preview = !canPlace
    ? null
    : draft && draft.key === previewKey
      ? draft.preview
      : defaultLegalPlacement(view.legalPlacements);
  const previewLegal = isLegalPreview(preview, view.legalPlacements);
  const setPreview = (next: KingdominoPreview | null) =>
    setDraft({ key: previewKey, preview: next });

  const rotatePreview = (pivotX?: number, pivotY?: number) => {
    if (preview) setPreview(rotatePreviewAt(preview, pivotX, pivotY));
  };

  const confirmPlace = () => {
    if (!preview || !canPlace || !previewLegal) return;
    send({ type: 'place-domino', x: preview.x, y: preview.y, orientation: preview.orientation });
  };

  useEffect(() => {
    if (!canPlace) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest('input, textarea, [role="dialog"]')) {
        return;
      }
      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        if (preview) setDraft({ key: previewKey, preview: rotatePreviewAt(preview) });
        return;
      }
      if (e.key === 'Enter') {
        if (e.target instanceof HTMLButtonElement) return;
        e.preventDefault();
        if (!preview || !isLegalPreview(preview, view.legalPlacements)) return;
        sendAction({
          type: 'place-domino',
          x: preview.x,
          y: preview.y,
          orientation: preview.orientation,
        } satisfies KingdominoAction);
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
      if (!delta || !preview) return;
      e.preventDefault();
      setDraft({ key: previewKey, preview: nudgePreview(preview, delta[0], delta[1]) });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [canPlace, preview, previewKey, sendAction, view.legalPlacements]);

  // ── Whose kingdom is on the table ──
  const [watching, setWatching] = useState<string | null>(null);
  const fallbackId = me?.id ?? view.players[0]?.id ?? '';
  const viewedId = placing
    ? myId
    : watching && view.players.some((p) => p.id === watching)
      ? watching
      : fallbackId;
  const viewed = view.players.find((p) => p.id === viewedId);

  // ── A domino that fits nowhere is thrown away: say so once ──
  const discardMove = view.motion?.moves.find((move) => move.kind === 'discard');
  const [seenMotion, setSeenMotion] = useState(view.motion?.seq ?? 0);
  const [discardNotice, setDiscardNotice] = useState<string | null>(null);
  if ((view.motion?.seq ?? 0) !== seenMotion) {
    setSeenMotion(view.motion?.seq ?? 0);
    if (discardMove) {
      const who = view.players.find((p) => p.id === discardMove.playerId);
      setDiscardNotice(
        `${discardMove.playerId === myId ? 'คุณ' : (who?.name ?? 'ผู้เล่น')}ทิ้งโดมิโน ${discardMove.dominoNumber} — ไม่มีที่ให้วางในอาณาจักร`,
      );
    }
  }
  useEffect(() => {
    if (!discardNotice) return;
    const timer = window.setTimeout(() => setDiscardNotice(null), DISCARD_NOTICE_MS);
    return () => window.clearTimeout(timer);
  }, [discardNotice]);

  // ── Who, in words ──
  let tone: TurnBannerTone = awaitingMe ? 'you' : 'other';
  let turnText: string;
  let hint: ReactNode;
  let tray: ReactNode;
  let buttons: ReactNode = null;

  if (gameOver) {
    tone = 'waiting';
    turnText = 'เกมจบแล้ว';
    hint = view.result?.reason ?? 'เกมจบแล้ว';
  } else if (view.phase === 'pick') {
    turnText = awaitingMe ? 'ตาคุณ — จองโดมิโน' : `${activeName} กำลังจองโดมิโน`;
    hint = awaitingMe
      ? 'แตะโดมิโนที่ว่างเพื่อวางคิงของคุณ — ใบบนสุดได้เล่นก่อนในรอบหน้า'
      : `รอ ${activeName} จองโดมิโน`;
  } else if (placing) {
    turnText = view.mustDiscard ? 'ตาคุณ — โดมิโนนี้วางไม่ได้' : 'ตาคุณ — วางโดมิโน';
    tray =
      view.pendingDominoNumber != null ? (
        <KingdominoDomino number={view.pendingDominoNumber} className="kd-tray-domino" />
      ) : undefined;
    if (view.mustDiscard) {
      hint = 'ไม่มีที่ให้วางโดมิโนนี้ในอาณาจักรของคุณ ต้องทิ้ง';
      buttons = (
        <Button variant="danger" onClick={() => send({ type: 'discard-domino' })}>
          ทิ้งโดมิโน
        </Button>
      );
    } else {
      hint =
        preview && !previewLegal ? (
          <span className="kd-hint-bad">วางตรงนี้ไม่ได้ — ต้องติดภูมิประเทศเดียวกันหรือปราสาท</span>
        ) : (
          'แตะช่องเพื่อย้าย · แตะโดมิโนเพื่อหมุน · ลากได้'
        );
      buttons = (
        <>
          <Button variant="secondary" disabled={!preview} onClick={() => rotatePreview()}>
            <RotateCw size={16} aria-hidden /> หมุน
          </Button>
          <Button disabled={!previewLegal} onClick={confirmPlace}>
            วางตรงนี้
          </Button>
        </>
      );
    }
  } else {
    turnText = view.mustDiscard ? `${activeName} ต้องทิ้งโดมิโน` : `${activeName} กำลังวางโดมิโน`;
    hint = `รอ ${activeName} วางโดมิโน`;
  }

  const seats: KdSeatInfo[] = view.playerOrder.flatMap((playerId) => {
    const player = view.players.find((p) => p.id === playerId);
    if (!player) return [];
    const isActive = !gameOver && playerId === view.activePlayerId;
    return [
      {
        player,
        isMe: playerId === myId,
        active: isActive,
        status: isActive
          ? view.phase === 'pick'
            ? 'กำลังจองโดมิโน'
            : 'กำลังวางโดมิโน'
          : `ปราสาทสี${KINGDOMINO_COLOR_LABEL_TH[player.color]}`,
        total: motion.totals[playerId] ?? player.scoreLive.total,
        viewed: playerId === viewedId,
      },
    ];
  });

  // ── Result ──
  const winners = new Set(view.result?.winners ?? []);
  const iWon = winners.has(myId);
  const standings: StandingsRow[] = (view.scores ?? []).map((score, index, all) => {
    const tiedAbove = all.findIndex(
      (other) =>
        other.total === score.total &&
        other.largestTerritory === score.largestTerritory &&
        other.totalCrowns === score.totalCrowns,
    );
    const bonus = score.middleKingdomBonus + score.harmonyBonus;
    return {
      id: score.playerId,
      playerId: score.playerId,
      name: score.name,
      isMe: score.playerId === myId,
      rank: (tiedAbove === -1 ? index : tiedAbove) + 1,
      value: `${score.total} แต้ม`,
      detail: `อาณาเขตใหญ่สุด ${score.largestTerritory} ช่อง · ${score.totalCrowns} มงกุฎ${
        bonus > 0 ? ` · โบนัส +${bonus}` : ''
      }`,
    };
  });

  const variants = [
    view.gridSize === 7 ? 'Mighty Duel 7×7' : null,
    view.middleKingdom ? 'Middle Kingdom' : null,
    view.harmony ? 'Harmony' : null,
  ].filter(Boolean);
  const pileBack = kingdominoDominoUrls(view.currentLine[0]?.dominoNumber ?? 1).back;

  return (
    <>
      <GameTable
        className="kd-page"
        topBar={
          <GameTopBar
            title="Kingdomino"
            meta={`รอบ ${view.round}/${view.roundsTotal}${variants.length ? ` · ${variants.join(' · ')}` : ''}`}
            turn={<TurnBanner tone={tone}>{turnText}</TurnBanner>}
            steps={
              <TurnSteps
                current={gameOver ? null : view.phase}
                steps={[
                  { id: 'place', label: 'วางโดมิโน' },
                  { id: 'pick', label: 'จองโดมิโน' },
                ]}
              />
            }
            actions={
              <Button
                variant="ghost"
                size="sm"
                aria-label={motion.sound ? 'ปิดเสียง' : 'เปิดเสียง'}
                aria-pressed={motion.sound}
                onClick={motion.toggleSound}
              >
                {motion.sound ? (
                  <Volume2 size={18} aria-hidden />
                ) : (
                  <VolumeX size={18} aria-hidden />
                )}
              </Button>
            }
            onLeave={onLeave}
            onRestart={onRestart}
          />
        }
        seats={
          <KdSeats
            seats={seats}
            myId={myId}
            gridSize={view.gridSize}
            hiddenDominoes={motion.hiddenDominoes}
            onView={setWatching}
          />
        }
        notice={
          discardNotice && !gameOver ? (
            <Notice onDismiss={() => setDiscardNotice(null)}>{discardNotice}</Notice>
          ) : undefined
        }
        actions={
          <ActionBar hint={hint} tray={tray} steady ariaLabel="การกระทำในตานี้">
            {buttons}
          </ActionBar>
        }
      >
        <div className="kd-stage kd-art">
          <section className="kd-realm">
            <div className="kd-tabs" role="group" aria-label="เลือกอาณาจักรที่จะดู">
              {view.playerOrder.map((playerId) => {
                const player = view.players.find((p) => p.id === playerId);
                if (!player) return null;
                return (
                  <button
                    key={playerId}
                    type="button"
                    className="kd-tab"
                    aria-pressed={playerId === viewedId}
                    data-turn={(!gameOver && playerId === view.activePlayerId) || undefined}
                    disabled={placing && playerId !== myId}
                    style={{ '--kd-color': KINGDOMINO_COLOR_HEX[player.color] } as CSSProperties}
                    onClick={() => setWatching(playerId)}
                  >
                    <span className="kd-dot" aria-hidden />
                    <span className="kd-tab__name">
                      {playerId === myId ? 'ของคุณ' : player.name}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="kd-fit">
              {viewed ? (
                <KingdominoKingdomGrid
                  key={viewed.id}
                  playerId={viewed.id}
                  name={viewed.name}
                  color={viewed.color}
                  kingdom={viewed.kingdom}
                  gridSize={view.gridSize}
                  layout={DEFAULT_KINGDOMINO_LAYOUT}
                  highlightMine={viewed.id === myId}
                  interactive={canPlace && viewed.id === myId}
                  legalPlacements={viewed.id === myId ? view.legalPlacements : []}
                  pendingDominoNumber={viewed.id === myId ? view.pendingDominoNumber : null}
                  preview={viewed.id === myId ? preview : null}
                  previewInvalid={viewed.id === myId && Boolean(preview) && !previewLegal}
                  onPreviewChange={viewed.id === myId ? setPreview : undefined}
                  onRotatePreview={viewed.id === myId ? rotatePreview : undefined}
                  hiddenDominoes={motion.hiddenDominoes}
                />
              ) : null}
            </div>
          </section>

          <section className="kd-market" aria-label="แถวโดมิโน">
            <div className="kd-market__lines">
              <KingdominoDraftLine
                title={view.firstRoundPick ? 'เลือกใบแรก' : 'รอบนี้'}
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
                title="รอบหน้า"
                line={view.nextLine}
                kings={view.kings}
                myId={myId}
                interactive={canPick && !view.firstRoundPick}
                activeKingId={view.activeKingId}
                onPick={(i) => send({ type: 'pick-domino', lineIndex: i })}
                discardedNumber={view.lastDiscardedDomino}
                emptyText={
                  view.firstRoundPick ? 'เปิดเมื่อทุกคนจองใบแรกครบ' : 'รอบสุดท้าย — ไม่มีแถวต่อไป'
                }
                aside={
                  <span
                    className="kd-pile"
                    aria-label={`กองโดมิโนเหลือ ${view.drawPileCount} ใบ`}
                    {...flyAnchor(kdAnchor.pile)}
                  >
                    <img src={pileBack} alt="" draggable={false} />
                    {view.drawPileCount}
                  </span>
                }
              />
            </div>
            {viewed ? (
              <div className="kd-market__score">
                <KingdominoScorePanel
                  score={viewed.scoreLive}
                  title={viewed.id === myId ? 'คะแนนของคุณ' : `คะแนนของ ${viewed.name}`}
                />
              </div>
            ) : null}
          </section>
        </div>
      </GameTable>

      {gameOver && view.scores && !motion.busy ? (
        <GameOverModal
          titleId={GAME_OVER_TITLE_ID}
          gameId="kingdomino"
          tone={iWon ? (winners.size > 1 ? 'default' : 'win') : 'lose'}
          onLeave={onLeave}
          onRestart={onRestart}
          panelClassName="kd-art"
        >
          <div className="kd-end">
            <h2 id={GAME_OVER_TITLE_ID} className="kd-end__title">
              {winners.size > 1 ? 'เสมอ' : iWon ? 'คุณชนะ!' : 'จบเกม'}
            </h2>
            {view.result?.reason ? <p className="kd-end__reason">{view.result.reason}</p> : null}
            <Standings ariaLabel="ผลการแข่งขัน" rows={standings} />
          </div>
        </GameOverModal>
      ) : null}
    </>
  );
}
