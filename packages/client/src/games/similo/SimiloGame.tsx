import {
  DndContext,
  DragOverlay,
  pointerWithin,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { useMemo, useState } from 'react';
import type {
  SimiloAction,
  SimiloHandCardView,
  SimiloOrientation,
  SimiloPlayedClueView,
  SimiloPlayerEliminationReason,
  SimiloPlayerView,
} from 'shared';
import { SIMILO_MAX_ROUNDS, similoDeckLabel } from 'shared';
import {
  ActionBar,
  GameDialog,
  GameTable,
  GameTopBar,
  Standings,
  TurnBanner,
  fly,
  flyAnchor,
  seatAnchor,
  useFlightsOnChange,
  type StandingsRow,
  type TurnBannerTone,
  TurnSteps,
} from '../../components/game-kit';
import { GameOverModal } from '../../components/game-shell';
import {
  PLAYER_HAND_DOCK_PEEK_RESERVE_PX,
  PlayerHand,
  useHandOrder,
  usePlayDragSensors,
  withHandSorting,
} from '../../components/player-hand';
import { Button } from '../../components/ui';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import { cn } from '../../utils/cn';
import { SimiloBoard, SimiloClueFace, SimiloOrientationIcon } from './components/SimiloBoard';
import { SimiloSeats } from './components/SimiloSeats';
import { SIMILO_HAND_ANCHOR, similoClueAnchor } from './lib/similoAnchors';
import { buildSimiloSeats } from './lib/similoSeats';
import { SIMILO_ORIENTATION_LABEL, parseSimiloClueDropTarget } from './similoClueDrop';
import './similo.css';

type Props = {
  gameState: SimiloPlayerView;
  myId: string;
  sendAction: (action: unknown) => void;
  onLeave: () => void;
  onRestart?: () => void;
};

const HAND_DRAG_PREFIX = 'hand';
const GAME_OVER_TITLE_ID = 'similo-game-over-title';
const CLUE_FLY_MS = 1300;

const ELIMINATION_REASON: Record<SimiloPlayerEliminationReason, string> = {
  secret: 'เอาตัวละครลับออก',
  timeout: 'หมดเวลา ไม่ได้ยืนยัน',
};

/** The latest round that knocked somebody out, if any. */
function lastKnockout(gs: SimiloPlayerView) {
  for (let index = gs.playedClues.length - 1; index >= 0; index -= 1) {
    const clue = gs.playedClues[index]!;
    if ((clue.roundResolution?.playersEliminated.length ?? 0) > 0) return clue;
  }
  return null;
}

/** A newly played clue travels from whoever gave it to its place beside the board. */
function similoFlights(prev: SimiloPlayerView, next: SimiloPlayerView, myId: string) {
  if (next.playedClues.length <= prev.playedClues.length) return;
  const clue = next.playedClues[next.playedClues.length - 1]!;
  const giver = next.clueGiverId;
  fly({
    node: (
      <span className="similo-fly">
        <SimiloClueFace clue={clue} />
      </span>
    ),
    from: giver === myId ? [SIMILO_HAND_ANCHOR, seatAnchor(giver)] : seatAnchor(giver),
    to: similoClueAnchor(clue.round),
    size: 'to',
    duration: CLUE_FLY_MS,
    fade: false,
    reveal: 'place',
  });
}

export function SimiloGame({ gameState: gs, myId, sendAction, onLeave, onRestart }: Props) {
  const handOrder = useHandOrder();
  const playSensors = usePlayDragSensors();
  const send = (action: SimiloAction) => sendAction(action);

  const [dragHandId, setDragHandId] = useState<string | null>(null);
  const [selectedHandId, setSelectedHandId] = useState<string | null>(null);
  const [pickedViewId, setPickedViewId] = useState<string | null>(null);
  const [openClue, setOpenClue] = useState<SimiloPlayedClueView | null>(null);
  // Knock-outs that happened before this screen opened are not announced again.
  const [seenKnockoutRound, setSeenKnockoutRound] = useState(() => lastKnockout(gs)?.round ?? 0);

  const isClueGiver = gs.myRole === 'clue_giver';
  const terminal = gs.phase === 'game_over' || gs.phase === 'aborted';
  const discuss = gs.phase === 'discuss';
  const discussGuessers = useMemo(() => gs.discussGuessers ?? [], [gs.discussGuessers]);
  const clueGiver = gs.players.find((player) => player.id === gs.clueGiverId);

  // The clue giver looks at one guesser's marks at a time.
  const viewedGuesser = isClueGiver
    ? (discussGuessers.find((guesser) => guesser.id === pickedViewId) ?? discussGuessers[0] ?? null)
    : null;

  const canPlayClue = gs.canAct && gs.phase === 'play_clue' && isClueGiver;
  const canPickGrid = gs.canAct && discuss && !isClueGiver;
  const hand = isClueGiver && !terminal ? (gs.clueHand ?? []) : [];
  const showHand = hand.length > 0;
  const selectedCard = canPlayClue
    ? (hand.find((card) => card.instanceId === selectedHandId) ?? null)
    : null;
  const draggingCard = dragHandId
    ? (hand.find((card) => card.instanceId === dragHandId) ?? null)
    : null;
  const dropping = canPlayClue && draggingCard != null;

  useYourTurnToast(gs.canAct, gs.phase === 'play_clue' || discuss);
  useFlightsOnChange(gs, (prev, next) => similoFlights(prev, next, myId));

  const outIndices = useMemo(() => {
    if (isClueGiver) return new Set(viewedGuesser?.eliminatedIndices ?? []);
    return new Set(gs.grid.filter((cell) => cell.grayedForViewer).map((cell) => cell.index));
  }, [isClueGiver, viewedGuesser, gs.grid]);
  const pendingIndices = useMemo(
    () => new Set(isClueGiver && discuss ? (viewedGuesser?.picks ?? []) : []),
    [isClueGiver, discuss, viewedGuesser],
  );

  const secretCharacterId =
    gs.gameOverReveal?.secretCharacterId ?? (isClueGiver ? gs.secretCharacter?.id : null) ?? null;

  const playClue = (handInstanceId: string, orientation: SimiloOrientation) => {
    if (!canPlayClue) return;
    setSelectedHandId(null);
    send({ type: 'play_clue', handInstanceId, orientation });
  };

  const onDragStart = (event: DragStartEvent) => {
    const id = String(event.active.id);
    if (!id.startsWith(`${HAND_DRAG_PREFIX}-`)) return;
    setDragHandId(id.slice(HAND_DRAG_PREFIX.length + 1));
  };

  const onDragEnd = (event: DragEndEvent) => {
    setDragHandId(null);
    const id = String(event.active.id);
    if (!id.startsWith(`${HAND_DRAG_PREFIX}-`)) return;
    const orientation = parseSimiloClueDropTarget(event.over?.id?.toString());
    if (orientation) playClue(id.slice(HAND_DRAG_PREFIX.length + 1), orientation);
  };

  // ── Words ──────────────────────────────────────────────────────────────

  const deckLabel = (gs.selectedDeckIds ?? []).map((id) => similoDeckLabel(id)).join(' + ');
  const meta = [
    `รอบ ${Math.min(gs.round, SIMILO_MAX_ROUNDS)}/${SIMILO_MAX_ROUNDS}`,
    `เอาออก ${gs.removalsRequired} ใบ`,
    gs.gameMode === 'team' ? 'ทีม' : 'แข่งขัน',
    deckLabel,
  ]
    .filter(Boolean)
    .join(' · ');

  const myPickCount = gs.myDiscussPicks?.length ?? 0;
  const progress = `ยืนยันแล้ว ${gs.discussProgress.confirmed}/${gs.discussProgress.total}`;

  let turnTone: TurnBannerTone = 'other';
  let turnText = '';
  let hint = '';
  if (gs.phase === 'aborted') {
    turnTone = 'waiting';
    turnText = 'เกมถูกยกเลิก';
    hint = gs.abortReason ?? '';
  } else if (gs.phase === 'game_over') {
    turnTone = 'waiting';
    turnText = 'จบเกม';
    hint = gs.gameResult?.reason ?? '';
  } else if (gs.phase === 'play_clue') {
    if (canPlayClue) {
      turnTone = 'you';
      turnText = 'ตาคุณ — เล่นคำใบ้ 1 ใบ';
      hint = selectedCard
        ? `${selectedCard.label} คล้ายหรือต่างจาก ${gs.secretCharacter?.label ?? 'ตัวละครลับ'}?`
        : `ตัวละครลับคือ ${gs.secretCharacter?.label ?? '—'} — แตะการ์ดในมือ หรือลากไปวางบนกระดาน`;
    } else {
      turnText = `${clueGiver?.name ?? 'คนใบ้'} กำลังเลือกคำใบ้`;
      hint = gs.eliminated ? 'คุณตกรอบแล้ว — ดูเกมต่อได้' : 'รอคำใบ้ใบต่อไป';
    }
  } else if (isClueGiver) {
    turnText = `คนทายกำลังเอาออก ${gs.removalsRequired} ใบ`;
    hint = viewedGuesser
      ? `เส้นประคือการ์ดที่ ${viewedGuesser.name} กำลังเลือก · ${progress}`
      : progress;
  } else if (gs.eliminated) {
    turnText = `คนทายกำลังเอาออก ${gs.removalsRequired} ใบ`;
    hint = 'คุณตกรอบแล้ว — ดูเกมต่อได้';
  } else if (canPickGrid) {
    turnTone = 'you';
    turnText = `เอาออก ${gs.removalsRequired} ใบที่ไม่ใช่ตัวละครลับ`;
    if (gs.gameMode === 'team') {
      hint = gs.teamDiscussAligned
        ? 'ทุกคนเลือกชุดเดียวกันแล้ว — กดยืนยันได้'
        : myPickCount >= gs.removalsRequired
          ? 'รอให้ทั้งทีมเลือกชุดเดียวกับคุณ'
          : `ทั้งทีมต้องเลือกชุดเดียวกัน · เลือกแล้ว ${myPickCount}/${gs.removalsRequired}`;
    } else {
      hint = `แตะการ์ดเพื่อเลือก แตะซ้ำเพื่อยกเลิก · เลือกแล้ว ${myPickCount}/${gs.removalsRequired}`;
    }
  } else {
    turnTone = 'waiting';
    turnText = 'ยืนยันแล้ว — รอคนอื่น';
    hint = progress;
  }

  const seats = buildSimiloSeats(gs, myId, viewedGuesser?.id ?? null);

  // ── Results ────────────────────────────────────────────────────────────

  const knockout = terminal ? null : lastKnockout(gs);
  const knockoutOpen = knockout != null && knockout.round > seenKnockoutRound;

  const winnerIds = new Set(gs.gameResult?.winners ?? []);
  const iWon = gs.phase === 'game_over' && winnerIds.has(myId);
  const anyWinner = winnerIds.size > 0;
  const teamGame = gs.gameMode === 'team';
  const overTitle =
    gs.phase === 'aborted'
      ? 'เกมถูกยกเลิก'
      : teamGame
        ? anyWinner
          ? 'ทีมชนะ!'
          : 'ทีมแพ้'
        : iWon
          ? 'คุณชนะ!'
          : anyWinner
            ? 'จบเกม'
            : 'ไม่มีผู้ชนะ';
  const standings: StandingsRow[] = [...gs.players]
    .sort((a, b) => Number(winnerIds.has(b.id)) - Number(winnerIds.has(a.id)))
    .map((player) => ({
      id: player.id,
      playerId: player.id,
      name: player.name,
      isMe: player.id === myId,
      rank: winnerIds.has(player.id) ? 1 : 2,
      value: winnerIds.has(player.id) ? 'ชนะ' : 'แพ้',
      detail:
        player.role === 'clue_giver' ? 'คนใบ้' : player.eliminated ? 'คนทาย · ตกรอบ' : 'คนทาย',
    }));

  return (
    <DndContext
      sensors={playSensors}
      collisionDetection={withHandSorting(pointerWithin)}
      onDragStart={onDragStart}
      onDragCancel={() => setDragHandId(null)}
      onDragEnd={onDragEnd}
    >
      <GameTable
        className={cn('similo-page', dropping && 'similo-page--dragging')}
        topBar={
          <GameTopBar
            title="Similo"
            meta={meta}
            turn={<TurnBanner tone={turnTone}>{turnText}</TurnBanner>}
            steps={
              <TurnSteps
                label="ลำดับในหนึ่งรอบ"
                current={terminal ? null : gs.phase}
                steps={[
                  { id: 'play_clue', label: 'เล่นคำใบ้' },
                  { id: 'discuss', label: 'เอาออก' },
                ]}
              />
            }
            onLeave={onLeave}
            onRestart={onRestart}
          />
        }
        seats={
          <SimiloSeats
            seats={seats}
            myId={myId}
            onView={isClueGiver ? setPickedViewId : undefined}
          />
        }
        actions={
          <ActionBar steady hint={hint}>
            {canPlayClue ? (
              <>
                <Button
                  variant="secondary"
                  disabled={!selectedCard}
                  onClick={() => selectedCard && playClue(selectedCard.instanceId, 'different')}
                >
                  <SimiloOrientationIcon orientation="different" size={16} />
                  {SIMILO_ORIENTATION_LABEL.different}
                </Button>
                <Button
                  variant="secondary"
                  disabled={!selectedCard}
                  onClick={() => selectedCard && playClue(selectedCard.instanceId, 'similar')}
                >
                  <SimiloOrientationIcon orientation="similar" size={16} />
                  {SIMILO_ORIENTATION_LABEL.similar}
                </Button>
              </>
            ) : null}
            {discuss && !isClueGiver && !gs.eliminated && !gs.discussConfirmed ? (
              <Button
                variant="primary"
                disabled={!gs.canConfirmDiscuss}
                onClick={() => send({ type: 'confirm_discuss' })}
              >
                ยืนยันการเลือก
              </Button>
            ) : null}
          </ActionBar>
        }
        dock={
          showHand ? (
            <div
              className="similo-hand-space"
              style={{ height: PLAYER_HAND_DOCK_PEEK_RESERVE_PX }}
              {...flyAnchor(SIMILO_HAND_ANCHOR)}
            />
          ) : undefined
        }
      >
        <SimiloBoard
          gs={gs}
          outIndices={outIndices}
          outOwnerName={isClueGiver ? viewedGuesser?.name : undefined}
          pendingIndices={pendingIndices}
          secretCharacterId={secretCharacterId}
          canPick={canPickGrid}
          onPick={(gridIndex) => send({ type: 'toggle_discuss_pick', gridIndex })}
          onOpenClue={setOpenClue}
          dropping={dropping}
          onChoose={
            selectedCard && !dropping
              ? (orientation) => playClue(selectedCard.instanceId, orientation)
              : undefined
          }
        />
      </GameTable>

      {showHand ? (
        <PlayerHand<SimiloHandCardView>
          {...handOrder}
          cards={hand}
          getCardId={(card) => card.instanceId}
          dragMode={canPlayClue ? 'play' : 'none'}
          dockPeek
          draggableIdPrefix={HAND_DRAG_PREFIX}
          selectedIds={selectedCard ? [selectedCard.instanceId] : []}
          onSelectToggle={
            canPlayClue
              ? (id) => setSelectedHandId((current) => (current === id ? null : id))
              : undefined
          }
          className="similo-player-hand-dock"
          renderCard={({ card }) => (
            <div className="similo-hand-card">
              <img src={card.imageUrl} alt="" loading="lazy" />
              <span>{card.label}</span>
            </div>
          )}
          getPreview={(card) => ({ src: card.imageUrl, alt: card.label, caption: card.label })}
          aria-label="มือการ์ดคำใบ้"
        />
      ) : null}

      <DragOverlay dropAnimation={null}>
        {draggingCard ? (
          <img className="similo-drag-card" src={draggingCard.imageUrl} alt="" />
        ) : null}
      </DragOverlay>

      <GameDialog
        open={openClue != null}
        onClose={() => setOpenClue(null)}
        title={openClue?.label ?? ''}
        description={
          openClue
            ? `คำใบ้รอบ ${openClue.round} — ${SIMILO_ORIENTATION_LABEL[openClue.orientation]}${
                openClue.orientation === 'similar' ? 'ตัวละครลับ' : 'จากตัวละครลับ'
              }`
            : undefined
        }
        actions={<Button onClick={() => setOpenClue(null)}>ปิด</Button>}
      >
        {openClue ? (
          <div className="similo-clue-view">
            <SimiloClueFace clue={openClue} />
            {openClue.roundResolution && openClue.roundResolution.playersEliminated.length > 0 ? (
              <ul className="similo-knockouts" aria-label="ตกรอบหลังรอบนี้">
                {openClue.roundResolution.playersEliminated.map((player) => (
                  <li key={player.playerId}>
                    <strong>{player.playerName}</strong>
                    <span>ตกรอบ · {ELIMINATION_REASON[player.reason]}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}
      </GameDialog>

      <GameDialog
        open={knockoutOpen}
        onClose={() => setSeenKnockoutRound(knockout?.round ?? seenKnockoutRound)}
        title={
          knockout?.roundResolution?.playersEliminated.length === 1
            ? 'มีผู้ตกรอบ'
            : `ตกรอบ ${knockout?.roundResolution?.playersEliminated.length ?? 0} คน`
        }
        description={knockout ? `จบรอบ ${knockout.round} — คนเหล่านี้จะไม่ได้ทายต่อ` : undefined}
        actions={
          <Button onClick={() => setSeenKnockoutRound(knockout?.round ?? seenKnockoutRound)}>
            เข้าใจแล้ว
          </Button>
        }
      >
        <ul className="similo-knockouts">
          {(knockout?.roundResolution?.playersEliminated ?? []).map((player) => (
            <li key={player.playerId}>
              <strong>
                {player.playerName}
                {player.playerId === myId ? ' (คุณ)' : ''}
              </strong>
              <span>{ELIMINATION_REASON[player.reason]}</span>
            </li>
          ))}
        </ul>
      </GameDialog>

      {terminal ? (
        <GameOverModal
          titleId={GAME_OVER_TITLE_ID}
          gameId="similo"
          onLeave={onLeave}
          onRestart={onRestart}
          tone={gs.phase === 'aborted' ? 'default' : iWon ? 'win' : 'lose'}
          celebrate={iWon}
        >
          <div className="similo-end">
            <h2 id={GAME_OVER_TITLE_ID} className="similo-end__title">
              {overTitle}
            </h2>
            {gs.phase === 'aborted' ? (
              gs.abortReason ? (
                <p className="similo-end__reason">{gs.abortReason}</p>
              ) : null
            ) : gs.gameResult?.reason ? (
              <p className="similo-end__reason">{gs.gameResult.reason}</p>
            ) : null}
            {gs.gameOverReveal ? (
              <figure className="similo-end__secret">
                <img src={gs.gameOverReveal.secretImageUrl} alt="" loading="lazy" />
                <figcaption>
                  <span>ตัวละครลับ</span>
                  <strong>{gs.gameOverReveal.secretLabel}</strong>
                </figcaption>
              </figure>
            ) : null}
            {gs.phase === 'game_over' && !teamGame && anyWinner ? (
              <Standings ariaLabel="ผลของแต่ละคน" rows={standings} />
            ) : null}
          </div>
        </GameOverModal>
      ) : null}
    </DndContext>
  );
}
