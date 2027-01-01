import {
  DndContext,
  DragOverlay,
  pointerWithin,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FugitiveAction, FugitiveDrawPile, FugitivePlayerView } from 'shared';
import { sprintValue } from 'shared';
import { Siren } from 'lucide-react';
import {
  ActionBar,
  GameTable,
  GameTopBar,
  Notice,
  TurnBanner,
  useFlightsOnChange,
  type TurnBannerTone,
  TurnSteps,
} from '../../components/game-kit';
import {
  PLAYER_HAND_DOCK_PEEK_RESERVE_PX,
  PlayerHand,
  useHandOrder,
  useLockBodyScroll,
  useNewlyDrawnCardIds,
  usePlayDragSensors,
  withHandSorting,
} from '../../components/player-hand';
import { Button } from '../../components/ui';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import { cn } from '../../utils/cn';
import { FugitiveCardFace } from './components/FugitiveCardFace';
import { FugitiveDeckPiles } from './components/FugitiveDeckPiles';
import { FugitiveGameOver } from './components/FugitiveGameOver';
import { FugitiveHandDropZone } from './components/FugitiveHandDropZone';
import { FugitiveMarshalNotepad } from './components/FugitiveMarshalNotepad';
import { FugitiveSeats } from './components/FugitiveSeats';
import { FugitiveTrail } from './components/FugitiveTrail';
import { fugitiveCardImageUrl } from './lib/cardMeta';
import { FUGITIVE_DROP_HAND, parsePileDragId } from './lib/fugitiveDraw';
import { fugitiveFlights } from './lib/fugitiveFlights';
import {
  applyStageHideout,
  applyStageSprint,
  emptyStaging,
  filterHandForDisplay,
  formatReachableLabel,
  FUGITIVE_DROP_HIDEOUT,
  FUGITIVE_DROP_SPRINT,
  handCardId,
  isCardAvailableFromHand,
  parseHandDragCardId,
  removeFromStaging,
  tryStageHideout,
  type StagingState,
} from './lib/fugitivePlacement';
import { buildFugitiveSeats } from './lib/fugitiveSeats';
import './fugitive.css';

type Props = {
  gameState: FugitivePlayerView;
  myId: string;
  sendAction: (action: unknown) => void;
  onLeave: () => void;
  onRestart?: () => void;
};

const NO_STAGING: StagingState = emptyStaging();
const NO_PICKS: readonly number[] = [];
const NO_VALUES: ReadonlySet<number> = new Set();
/** How long the result of a guess stays up once it has reached the trail. */
const GUESS_NOTICE_MS = 4200;

/**
 * State that belongs to one moment of the game: it reads as `initial` again as
 * soon as `key` changes, with no effect needed to clear it.
 */
function useMomentState<T>(key: string, initial: T) {
  const [box, setBox] = useState({ key, value: initial });
  const value = box.key === key ? box.value : initial;
  const set = useCallback(
    (next: T | ((current: T) => T)) =>
      setBox((current) => {
        const base = current.key === key ? current.value : initial;
        return {
          key,
          value: typeof next === 'function' ? (next as (current: T) => T)(base) : next,
        };
      }),
    [key, initial],
  );
  return [value, set] as const;
}

function numberList(numbers: readonly number[]) {
  return [...numbers].sort((a, b) => a - b).join(', ');
}

export function FugitiveGame({ gameState: gs, myId, sendAction, onLeave, onRestart }: Props) {
  const handOrder = useHandOrder();
  const send = (action: FugitiveAction) => sendAction(action);

  const isFugitive = gs.myRole === 'fugitive';
  const live = gs.phase !== 'game_over';
  const manhunt = gs.phase === 'manhunt';
  const isFirstTurn = gs.phase === 'fugitive_first';

  // ── What the viewer is putting together ────────────────────────────────

  const placeKey = `${gs.phase}|${gs.subphase}|${gs.hideouts.length}`;
  const [staging, setStaging] = useMomentState<StagingState>(placeKey, NO_STAGING);
  const [pendingCard, setPendingCard] = useMomentState<number | null>(placeKey, null);
  const [problem, setProblem] = useMomentState<string | null>(placeKey, null);
  const [picks, setPicks] = useMomentState<readonly number[]>(
    `${gs.lastGuessSeq}|${manhunt}`,
    NO_PICKS,
  );
  const [dragCard, setDragCard] = useState<number | null>(null);
  const [dragPile, setDragPile] = useState<FugitiveDrawPile | null>(null);
  const [drawOrigin, setDrawOrigin] = useState<DOMRect | null>(null);

  const hand = useMemo(() => gs.myHand ?? [], [gs.myHand]);
  const handVisible = useMemo(() => filterHandForDisplay(hand, staging), [hand, staging]);
  const handIds = useMemo(() => hand.map(handCardId), [hand]);
  const newlyDrawn = useNewlyDrawnCardIds(handIds);
  const inHand = useMemo(() => new Set(hand), [hand]);
  const noted = useMemo(() => new Set(gs.notedNumbers ?? []), [gs.notedNumbers]);

  const playSensors = usePlayDragSensors();
  const dragging = dragCard !== null || dragPile !== null;
  useLockBodyScroll(dragging);
  useYourTurnToast(gs.canAct && live, live);

  // ── A guess travels to the trail before its result shows ───────────────

  const [landedSeq, setLandedSeq] = useState(gs.lastGuessSeq);
  const [settledSeq, setSettledSeq] = useState(gs.lastGuessSeq);
  const [overReady, setOverReady] = useState(!live);
  const guessLanded = landedSeq >= gs.lastGuessSeq;

  useFlightsOnChange(gs, (prev, next) =>
    fugitiveFlights(prev, next, myId, (seq) => setLandedSeq((current) => Math.max(current, seq))),
  );

  // Nothing told us it landed (the tab was hidden, say): carry on regardless.
  useEffect(() => {
    if (guessLanded) return;
    const timer = window.setTimeout(() => setLandedSeq(gs.lastGuessSeq), 2400);
    return () => window.clearTimeout(timer);
  }, [guessLanded, gs.lastGuessSeq]);

  useEffect(() => {
    if (landedSeq <= settledSeq) return;
    const timer = window.setTimeout(() => setSettledSeq(landedSeq), GUESS_NOTICE_MS);
    return () => window.clearTimeout(timer);
  }, [landedSeq, settledSeq]);

  // Let the last move be seen before the result covers the table.
  useEffect(() => {
    if (live || overReady || !guessLanded) return;
    const timer = window.setTimeout(() => setOverReady(true), 1500);
    return () => window.clearTimeout(timer);
  }, [live, overReady, guessLanded]);

  const guess = gs.lastGuess;
  const guessInAir = guess != null && !guessLanded;
  const guessShown = guess != null && guessLanded && gs.lastGuessSeq > settledSeq ? guess : null;

  /** Until the guess lands, the hideouts it found still look hidden. */
  const hideouts = useMemo(() => {
    if (!guessInAir || !guess.hit) return gs.hideouts;
    return gs.hideouts.map((slot) =>
      slot.value !== undefined && guess.numbers.includes(slot.value)
        ? {
            ...slot,
            revealed: false,
            value: isFugitive ? slot.value : undefined,
            sprintValues: isFugitive ? slot.sprintValues : undefined,
          }
        : slot,
    );
  }, [gs.hideouts, guess, guessInAir, isFugitive]);

  const freshValues = useMemo(
    () => (guessShown?.hit ? new Set(guessShown.numbers) : NO_VALUES),
    [guessShown],
  );
  const revealedNumbers = useMemo(() => {
    const found = new Set<number>();
    for (const slot of hideouts) {
      if (slot.revealed && slot.value !== undefined) found.add(slot.value);
    }
    return found;
  }, [hideouts]);
  const hiddenCount = hideouts.filter((slot) => !slot.revealed).length;
  const guessPicks = picks.filter((n) => !revealedNumbers.has(n));

  // ── The Fugitive places ───────────────────────────────────────────────

  const stageHideout = (card: number) => {
    if (!isCardAvailableFromHand(card, hand, staging)) return;
    const result = tryStageHideout(gs.lastHideoutValue, card, staging.sprints);
    if (!result.ok) {
      setProblem(result.error ?? 'วาง Hideout ไม่ได้');
      return;
    }
    setStaging(applyStageHideout(staging, card));
    setPendingCard(null);
    setProblem(null);
  };

  const stageSprint = (card: number) => {
    if (!isCardAvailableFromHand(card, hand, staging)) return;
    const next = applyStageSprint(staging, card);
    if (!next) return;
    setStaging(next);
    setPendingCard(null);
    setProblem(null);
  };

  const unstage = (card: number) => {
    setStaging(removeFromStaging(staging, card));
    setPendingCard(null);
    setProblem(null);
  };

  const placement =
    staging.hideout !== null
      ? tryStageHideout(gs.lastHideoutValue, staging.hideout, staging.sprints)
      : null;

  const confirmPlace = () => {
    if (staging.hideout === null || !placement?.ok) return;
    send({
      type: 'place_hideout',
      hideoutCard: staging.hideout,
      sprintCards: staging.sprints.length > 0 ? staging.sprints : undefined,
    });
  };

  const draw = (pile: FugitiveDrawPile, origin: DOMRect | null) => {
    setDrawOrigin(origin);
    send({ type: 'draw', pile });
  };

  const onDragStart = (event: DragStartEvent) => {
    const id = String(event.active.id);
    const card = parseHandDragCardId(id);
    if (card !== null) {
      setDragCard(card);
      return;
    }
    const pile = parsePileDragId(id);
    if (pile !== null) setDragPile(pile);
  };

  const onDragEnd = (event: DragEndEvent) => {
    const id = String(event.active.id);
    const over = event.over ? String(event.over.id) : '';
    setDragCard(null);
    setDragPile(null);

    const pile = parsePileDragId(id);
    if (pile !== null) {
      if (gs.canDraw && over === FUGITIVE_DROP_HAND) {
        const rect = event.active.rect.current.translated;
        draw(pile, rect ? new DOMRect(rect.left, rect.top, rect.width, rect.height) : null);
      }
      return;
    }

    if (!gs.canPlaceHideout) return;
    const card = parseHandDragCardId(id);
    if (card === null) return;
    if (over === FUGITIVE_DROP_HIDEOUT) stageHideout(card);
    else if (over === FUGITIVE_DROP_SPRINT) stageSprint(card);
  };

  // ── The Marshal notes and guesses ─────────────────────────────────────

  const selectNumber = (n: number) => {
    if (revealedNumbers.has(n)) return;
    if (manhunt) {
      setPicks(guessPicks.includes(n) ? NO_PICKS : [n]);
      return;
    }
    setPicks(guessPicks.includes(n) ? guessPicks.filter((x) => x !== n) : [...guessPicks, n]);
  };

  const allPicksNoted = guessPicks.length > 0 && guessPicks.every((n) => noted.has(n));

  const submitNote = () => {
    if (guessPicks.length === 0) return;
    send({ type: 'note', numbers: [...guessPicks], remove: allPicksNoted || undefined });
  };

  const submitGuess = () => {
    if (guessPicks.length === 0) return;
    if (gs.canManhuntGuess) send({ type: 'manhunt_guess', number: guessPicks[0]! });
    else if (gs.canGuess) send({ type: 'guess', numbers: [...guessPicks] });
    setPicks(NO_PICKS);
  };

  const skipGuess = () => {
    send({ type: 'guess', numbers: [] });
    setPicks(NO_PICKS);
  };

  // ── Whose turn, and what it asks for ──────────────────────────────────

  const other = gs.opponentName;
  let turnTone: TurnBannerTone = 'other';
  let turnText: string;
  let hint: string;

  if (!live) {
    turnTone = 'waiting';
    turnText = 'จบเกม';
    hint = gs.gameResult?.reason ?? '';
  } else if (gs.canDraw) {
    turnTone = 'you';
    turnText = `ตาคุณ — จั่วการ์ด ${gs.drawsRequired} ใบ`;
    hint = 'แตะกองจั่วที่ต้องการ หรือลากการ์ดลงมือ';
  } else if (gs.canPlaceHideout) {
    turnTone = 'you';
    turnText = 'ตาคุณ — วาง Hideout';
    if (placement && staging.hideout !== null) {
      hint = placement.ok
        ? `วาง ${staging.hideout}${
            staging.sprints.length > 0 ? ` · Sprint +${placement.sprintProvided}` : ''
          }`
        : (placement.error ?? '');
    } else if (pendingCard !== null) {
      hint = `การ์ด ${pendingCard} — แตะช่อง Hideout หรือ Sprint (+${sprintValue(pendingCard)})`;
    } else {
      const range = formatReachableLabel(gs.lastHideoutValue, staging.sprints);
      const first = !isFirstTurn
        ? ''
        : gs.hideoutsRequiredThisStep >= 2
          ? ' · วางได้ 1 หรือ 2 ใบ'
          : ' · วางอีกใบ หรือจบเทิร์น';
      hint = `${range}${first}`;
    }
  } else if (gs.canManhuntGuess) {
    turnTone = 'you';
    turnText = 'Manhunt — ทายทีละเลข';
    hint =
      guessPicks.length > 0
        ? `ทาย ${guessPicks[0]} — ผิดครั้งเดียว Fugitive หนีรอด`
        : `เหลืออีก ${hiddenCount} ที่ซ่อน — เลือกเลขในสมุดจด`;
  } else if (gs.canGuess) {
    turnTone = 'you';
    turnText = 'ตาคุณ — ทายที่ซ่อน';
    hint =
      guessPicks.length > 1
        ? `ทาย ${numberList(guessPicks)} — ต้องถูกทุกเลข`
        : guessPicks.length === 1
          ? `ทาย ${guessPicks[0]} หรือจดไว้ก่อน`
          : 'เลือกเลขในสมุดจดเพื่อทาย หรือข้าม';
  } else {
    const fugitiveActing = gs.activePlayerId === gs.fugitiveId;
    turnText = manhunt
      ? `Manhunt — ${other} กำลังทาย`
      : gs.subphase === 'draw'
        ? `${other} กำลังจั่วการ์ด`
        : fugitiveActing
          ? `${other} กำลังวาง Hideout`
          : `${other} กำลังทายที่ซ่อน`;
    hint = isFugitive
      ? manhunt
        ? 'ทายผิดครั้งเดียว คุณหนีรอด'
        : 'รอ Marshal'
      : guessPicks.length > 0
        ? `เลือกอยู่ ${numberList(guessPicks)}`
        : 'ระหว่างรอ เลือกเลขที่สงสัยแล้วจดไว้ได้';
  }

  const seats = buildFugitiveSeats(gs, myId);

  const marshalName = gs.players.find((player) => player.id === gs.marshalId)?.name ?? 'Marshal';
  const showHand = live && hand.length > 0;
  const showNotepad = !isFugitive && live;
  const heldCard = dragCard ?? pendingCard;

  let notice = null;
  if (guessShown) {
    const good = guessShown.hit !== isFugitive;
    notice = (
      <Notice tone={good ? 'success' : 'error'}>
        {marshalName} ทาย {guessShown.numbers.join(', ')} —{' '}
        {guessShown.hit ? 'ถูก! เปิดที่ซ่อน' : 'ผิด'}
      </Notice>
    );
  } else if (problem) {
    notice = (
      <Notice tone="error" onDismiss={() => setProblem(null)}>
        {problem}
      </Notice>
    );
  }

  return (
    <DndContext
      sensors={playSensors}
      collisionDetection={withHandSorting(pointerWithin)}
      onDragStart={onDragStart}
      onDragCancel={() => {
        setDragCard(null);
        setDragPile(null);
      }}
      onDragEnd={onDragEnd}
    >
      <GameTable
        className={cn('fug-page', dragging && 'fug-page--dragging')}
        topBar={
          <GameTopBar
            title="Fugitive"
            meta={`คุณคือ ${isFugitive ? 'Fugitive' : 'Marshal'}`}
            turn={<TurnBanner tone={turnTone}>{turnText}</TurnBanner>}
            steps={
              <TurnSteps
                current={live && !manhunt ? gs.subphase : null}
                steps={[
                  { id: 'draw', label: 'จั่วการ์ด' },
                  {
                    id: 'action',
                    label: gs.activePlayerId === gs.fugitiveId ? 'วาง Hideout' : 'ทายที่ซ่อน',
                  },
                ]}
              />
            }
            onLeave={onLeave}
            onRestart={onRestart}
          />
        }
        seats={<FugitiveSeats seats={seats} myId={myId} />}
        notice={notice}
        actions={
          <ActionBar steady hint={hint}>
            {gs.canPlaceHideout ? (
              <>
                {gs.canPass ? (
                  <Button variant="secondary" onClick={() => send({ type: 'pass' })}>
                    {isFirstTurn ? 'จบเทิร์น' : 'ข้าม'}
                  </Button>
                ) : null}
                <Button variant="primary" disabled={!placement?.ok} onClick={confirmPlace}>
                  วาง Hideout{staging.hideout !== null ? ` ${staging.hideout}` : ''}
                </Button>
              </>
            ) : null}
            {showNotepad ? (
              <>
                {gs.canGuess ? (
                  <Button variant="secondary" onClick={skipGuess}>
                    ข้าม
                  </Button>
                ) : null}
                {!manhunt ? (
                  <Button
                    variant="secondary"
                    disabled={guessPicks.length === 0}
                    onClick={submitNote}
                  >
                    {allPicksNoted ? 'ลบจด' : 'จด'}
                  </Button>
                ) : null}
                {gs.canGuess || gs.canManhuntGuess ? (
                  <Button
                    variant="primary"
                    disabled={guessPicks.length === 0 || guessPicks.some((n) => n > 41)}
                    onClick={submitGuess}
                  >
                    ทาย{guessPicks.length > 0 ? ` ${numberList(guessPicks)}` : ''}
                  </Button>
                ) : null}
              </>
            ) : null}
          </ActionBar>
        }
        dock={
          showHand ? (
            <div className="fug-hand-space" style={{ height: PLAYER_HAND_DOCK_PEEK_RESERVE_PX }} />
          ) : undefined
        }
      >
        <div className="fug-stage">
          {manhunt ? (
            <p className="fug-alert" role="status">
              <Siren size={18} aria-hidden />
              <span>
                <strong>Manhunt!</strong>{' '}
                {isFugitive
                  ? `${other} ทายทีละเลข — ผิดครั้งเดียวคุณหนีรอด`
                  : `ทายทีละเลขให้ครบ ${hiddenCount} ที่ซ่อน — ผิดครั้งเดียว Fugitive หนีรอด`}
              </span>
            </p>
          ) : null}

          <FugitiveTrail
            hideouts={hideouts}
            gameOver={!live && guessLanded}
            freshValues={freshValues}
            staging={
              gs.canPlaceHideout
                ? {
                    staging,
                    lastHideoutValue: gs.lastHideoutValue,
                    dragging: dragCard !== null,
                    heldCard,
                    onZone: (zone) => {
                      if (pendingCard === null) return;
                      if (zone === 'hideout') stageHideout(pendingCard);
                      else stageSprint(pendingCard);
                    },
                    onUnstage: unstage,
                  }
                : undefined
            }
          />

          <div className="fug-lower" data-pad={showNotepad || undefined}>
            {live && !manhunt ? (
              <FugitiveDeckPiles
                counts={gs.deckCounts}
                canDraw={gs.canDraw}
                drawsRequired={gs.drawsRequired}
                onDraw={draw}
              />
            ) : null}
            {showNotepad ? (
              <FugitiveMarshalNotepad
                title="สมุดจด"
                noted={noted}
                revealed={revealedNumbers}
                inHand={inHand}
                picks={guessPicks}
                onSelect={selectNumber}
              />
            ) : null}
          </div>
        </div>
      </GameTable>

      <FugitiveHandDropZone active={dragPile !== null && gs.canDraw}>
        {showHand ? (
          <PlayerHand
            {...handOrder}
            cards={handVisible}
            getCardId={handCardId}
            dragMode={gs.canPlaceHideout ? 'play' : 'none'}
            dockPeek
            className="fug-player-hand-dock"
            renderCard={({ card }) => <FugitiveCardFace value={card} />}
            selectedIds={pendingCard !== null ? [handCardId(pendingCard)] : []}
            onSelectToggle={
              gs.canPlaceHideout
                ? (id) => {
                    const card = Number(id.replace('card-', ''));
                    if (Number.isNaN(card)) return;
                    setPendingCard(pendingCard === card ? null : card);
                    setProblem(null);
                  }
                : undefined
            }
            getPreview={(card) => ({
              src: fugitiveCardImageUrl(card),
              alt: `การ์ด ${card}`,
              caption: `Sprint +${sprintValue(card)}`,
            })}
            drawAnimation={{ newlyDrawnIds: newlyDrawn, drawFromRect: drawOrigin }}
            aria-label="มือของคุณ"
          />
        ) : null}
      </FugitiveHandDropZone>

      <DragOverlay dropAnimation={null}>
        {dragCard !== null ? (
          <FugitiveCardFace value={dragCard} className="fug-drag-card" />
        ) : dragPile !== null ? (
          <FugitiveCardFace faceDown className="fug-drag-card" />
        ) : null}
      </DragOverlay>

      {overReady ? (
        <FugitiveGameOver gameState={gs} myId={myId} onLeave={onLeave} onRestart={onRestart} />
      ) : null}
    </DndContext>
  );
}
