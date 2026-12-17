import { useEffect, useMemo, useRef, useState } from 'react';
import { type LostCitiesAction, type LostCitiesCard, type LostCitiesPlayerView } from 'shared';
import {
  GameHistoryDisclosure,
  GameOverModal,
  GamePlayHeader,
  GameShell,
} from '../../components/game-shell';
import { PlayerHand, useHandOrder, useNewlyDrawnCardIds } from '../../components/player-hand';
import { PlayerRosterStrip } from '../../components/player-roster';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import { cn } from '../../utils/cn';
import { LC_TITLE, lostCitiesCardAlt, lostCitiesCardImage } from './art';
import { LostCitiesCardActionModal } from './components/LostCitiesCardActionModal';
import { LostCitiesCardFace } from './components/LostCitiesCardFace';
import { LostCitiesExpedition } from './components/LostCitiesExpedition';
import { LostCitiesGameOverBody } from './components/LostCitiesGameOverBody';
import { LostCitiesMiddleRow } from './components/LostCitiesMiddleRow';
import { LostCitiesRoundEndModal } from './components/LostCitiesRoundEndModal';
import { buildLostCitiesRosterSeats } from './components/lostCitiesRosterSeats';
import './lost-cities.css';

type Props = {
  gameState: LostCitiesPlayerView;
  myId: string;
  sendAction: (action: unknown) => void;
  onLeave: () => void;
  onRestart?: () => void;
};

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return reduced;
}

export function LostCitiesGame({ gameState, myId, sendAction, onLeave, onRestart }: Props) {
  const view = gameState;
  const handOrder = useHandOrder();
  const reduceMotion = usePrefersReducedMotion();
  const animateMoves = !reduceMotion;
  const deckRef = useRef<HTMLElement | null>(null);
  const [drawFromRect, setDrawFromRect] = useState<DOMRect | null>(null);

  const isMyTurn = view.phase === 'playing' && view.currentPlayerId === myId;
  const canPlay = isMyTurn && view.turnStep === 'play' && view.canAct;
  const canDraw = isMyTurn && view.turnStep === 'draw' && view.canAct;
  const isGameOver = view.phase === 'game_over';

  useYourTurnToast(isMyTurn && !isGameOver, !isGameOver);

  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const handIds = useMemo(() => view.myHand.map((c) => c.id), [view.myHand]);
  const newlyDrawn = useNewlyDrawnCardIds(handIds);

  useEffect(() => {
    setSelectedCardId(null);
  }, [view.turnStep, view.currentPlayerId, view.roundNumber, view.phase]);

  const selectedCard = useMemo(
    () => (selectedCardId ? (view.myHand.find((c) => c.id === selectedCardId) ?? null) : null),
    [selectedCardId, view.myHand],
  );

  const selectedExpedition = selectedCard
    ? (view.players.find((p) => p.id === myId)?.expeditions[selectedCard.colour] ?? [])
    : [];

  const me = view.players.find((p) => p.id === myId);
  const opponent = view.players.find((p) => p.id !== myId);
  const rosterSeats = useMemo(() => buildLostCitiesRosterSeats(view), [view]);
  const activePlayer = view.players.find((p) => p.id === view.currentPlayerId);
  const iWon = Boolean(view.result?.winners.includes(myId));

  const send = (action: LostCitiesAction) => sendAction(action);

  const onHandSelect = (cardId: string) => {
    if (!canPlay) return;
    setSelectedCardId((prev) => (prev === cardId ? null : cardId));
  };

  const subtitle =
    view.phase === 'game_over'
      ? 'เกมจบแล้ว'
      : view.phase === 'round_end'
        ? `จบรอบ ${view.roundNumber}`
        : isMyTurn
          ? view.turnStep === 'play'
            ? 'เล่นหรือทิ้งการ์ด 1 ใบ'
            : 'จั่วการ์ด 1 ใบ'
          : `ตาของ ${activePlayer?.name ?? '…'}`;

  const waitingNames = view.players
    .filter((p) => !view.roundAcks.includes(p.id))
    .map((p) => p.name);

  return (
    <GameShell className="lc-page">
      <GamePlayHeader
        title={LC_TITLE}
        subtitle={
          <span className="inline-flex flex-wrap items-center gap-2">
            <span>
              รอบ {view.roundNumber}/{view.totalRounds}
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

      <GameHistoryDisclosure
        title={`ผู้เล่น · ${view.players.length} คน`}
        defaultOpen
        className="sticky top-4 z-20"
      >
        <PlayerRosterStrip
          layout="grid"
          myId={myId}
          ariaLabel="สถานะผู้เล่น Lost Cities"
          seats={rosterSeats}
        />
      </GameHistoryDisclosure>

      <section className="card lc-board p-3 sm:p-4">
        <p className={cn('lc-hint', isMyTurn && 'lc-hint--active')} aria-live="polite">
          {view.phase === 'playing'
            ? canDraw
              ? 'เลือกกองจั่ว หรือกองทิ้งที่ไฮไลต์ (ห้ามจั่วใบที่เพิ่งทิ้ง)'
              : canPlay
                ? 'แตะการ์ดในมือ แล้วเลือกเล่นลงเส้นทาง หรือทิ้ง'
                : `รอ ${activePlayer?.name ?? 'คู่แข่ง'}…`
            : view.lastEvent}
        </p>

        {opponent ? (
          <div>
            <p className="lc-row-label">คู่แข่ง · {opponent.name}</p>
            <div className="lc-expeditions" aria-label={`เส้นทางของ ${opponent.name}`}>
              {view.colours.map((colour) => (
                <LostCitiesExpedition
                  key={`opp-${colour}`}
                  colour={colour}
                  cards={opponent.expeditions[colour] ?? []}
                  projectedScore={opponent.projectedByColour[colour] ?? 0}
                  mirror
                  animateMoves={animateMoves}
                />
              ))}
            </div>
          </div>
        ) : null}

        <div>
          <p className="lc-row-label">กองทิ้ง · กองจั่วเหลือ {view.deckCount} ใบ</p>
          <LostCitiesMiddleRow
            colours={view.colours}
            discardTops={view.discardTops}
            discardCounts={view.discardCounts}
            deckCount={view.deckCount}
            justDiscardedColour={view.justDiscardedColour}
            legalDiscardDraws={view.legalDiscardDraws}
            canDraw={canDraw}
            deckRef={deckRef}
            onDrawDeck={(origin) => {
              setDrawFromRect(origin);
              send({ type: 'draw-deck' });
            }}
            onDrawDiscard={(colour, origin) => {
              setDrawFromRect(origin);
              send({ type: 'draw-discard', colour });
            }}
          />
        </div>

        {me ? (
          <div>
            <p className="lc-row-label">เส้นทางของคุณ</p>
            <div className="lc-expeditions" aria-label="เส้นทางของคุณ">
              {view.colours.map((colour) => (
                <LostCitiesExpedition
                  key={`me-${colour}`}
                  colour={colour}
                  cards={me.expeditions[colour] ?? []}
                  projectedScore={me.projectedByColour[colour] ?? 0}
                  animateMoves={animateMoves}
                />
              ))}
            </div>
          </div>
        ) : null}
      </section>

      {view.myHand.length > 0 ? (
        <>
          <div className="lc-hand-spacer" aria-hidden />
          <PlayerHand
            {...handOrder}
            cards={view.myHand}
            getCardId={(c: LostCitiesCard) => c.id}
            dragMode="reorder"
            selectedIds={selectedCardId ? [selectedCardId] : []}
            onSelectToggle={canPlay ? onHandSelect : undefined}
            disabledCardIds={canPlay ? [] : view.myHand.map((c) => c.id)}
            getPreview={(c) => ({
              src: lostCitiesCardImage(c),
              alt: lostCitiesCardAlt(c),
              caption: lostCitiesCardAlt(c),
            })}
            renderCard={({ card }) => <LostCitiesCardFace card={card} className="!w-full" />}
            drawAnimation={{
              newlyDrawnIds: newlyDrawn,
              drawFromRect,
              drawFromRef: deckRef,
            }}
            aria-label="มือของคุณ"
          />
        </>
      ) : null}

      <LostCitiesCardActionModal
        card={selectedCard}
        expedition={selectedExpedition}
        open={Boolean(selectedCard) && canPlay}
        onClose={() => setSelectedCardId(null)}
        onPlay={() => {
          if (!selectedCard) return;
          send({ type: 'play', cardId: selectedCard.id });
          setSelectedCardId(null);
        }}
        onDiscard={() => {
          if (!selectedCard) return;
          send({ type: 'discard', cardId: selectedCard.id });
          setSelectedCardId(null);
        }}
      />

      {view.phase === 'round_end' && view.latestRoundScore ? (
        <LostCitiesRoundEndModal
          open
          score={view.latestRoundScore}
          colours={view.colours}
          myId={myId}
          alreadyAcked={view.roundAcks.includes(myId)}
          waitingNames={waitingNames.filter((n) => n !== me?.name)}
          onAck={() => send({ type: 'ack-round' })}
        />
      ) : null}

      {isGameOver ? (
        <GameOverModal
          titleId="lc-game-over"
          gameId="lost-cities"
          onLeave={onLeave}
          onRestart={onRestart}
          tone={iWon ? 'win' : 'lose'}
        >
          <LostCitiesGameOverBody view={view} myId={myId} />
        </GameOverModal>
      ) : null}
    </GameShell>
  );
}
