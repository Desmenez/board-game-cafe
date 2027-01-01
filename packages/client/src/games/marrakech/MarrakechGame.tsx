import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ArrowUp, RotateCcw, RotateCw } from 'lucide-react';
import {
  connectedColorArea,
  rotateFacing,
  type MarrakechAction,
  type MarrakechAssam,
  type MarrakechCell,
  type MarrakechFacing,
  type MarrakechPaymentEvent,
  type MarrakechPlayerView,
  type MarrakechRugCells,
  type MarrakechTurn,
} from 'shared';
import {
  ActionBar,
  GameTable,
  GameTopBar,
  Notice,
  TurnBanner,
  type TurnBannerTone,
  TurnSteps,
} from '../../components/game-kit';
import { GameOverModal } from '../../components/game-shell';
import { Button } from '../../components/ui';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import { ASSAM_FACING_DEG, assamMoveMatches } from './assamMotion';
import { MARRAKECH_FACING_LABEL } from './labels';
import { MarrakechBoard } from './components/MarrakechBoard';
import { MarrakechGameOverBody } from './components/MarrakechGameOverBody';
import { MarrakechSeats } from './components/MarrakechSeats';
import { MarrakechTray } from './components/MarrakechTray';
import { SlipperDie } from './components/SlipperDie';
import { useMarrakechFlights } from './marrakechFlights';
import './marrakech.css';

const GAME_OVER_TITLE_ID = 'mk-game-over-title';
/** How long the tribute notice and the pulsing rug area stay up. */
const TRIBUTE_MS = 4200;
/** Coins are still in the air: hold the final scores back this long after a payment. */
const PAYOUT_MS = 2200;

type Tribute = { payment: MarrakechPaymentEvent; cells: MarrakechCell[] };

type Props = {
  gameState: MarrakechPlayerView;
  myId: string;
  sendAction: (action: unknown) => void;
  onLeave: () => void;
  onRestart?: () => void;
};

/** Local preview offset from baseline facing: −1 left, 0 straight, +1 right (no 180°). */
type TurnOffset = -1 | 0 | 1;

type AssamWalk = { from: MarrakechAssam; steps: number; token: number };

/** Pre-roll purses, rugs, and copy. Shown until the die and Assam's walk finish. */
type ScoreHold = {
  players: MarrakechPlayerView['players'];
  rugs: MarrakechPlayerView['rugs'];
  lastEvent: string;
  activePlayerId: string;
  phase: MarrakechPlayerView['phase'];
};

function presentationOf(view: MarrakechPlayerView): ScoreHold {
  return {
    players: view.players,
    rugs: view.rugs,
    lastEvent: view.lastEvent,
    activePlayerId: view.activePlayerId,
    phase: view.phase,
  };
}

function offsetToTurn(offset: TurnOffset): MarrakechTurn {
  if (offset < 0) return 'left';
  if (offset > 0) return 'right';
  return 'straight';
}

function paymentKey(p: MarrakechPaymentEvent): string {
  return `${p.fromId}|${p.toId}|${p.amount}|${p.areaSize}|${p.color}`;
}

function phaseSubtitle(view: MarrakechPlayerView): string {
  const active = view.players.find((p) => p.id === view.activePlayerId);
  const name = active?.name ?? '…';
  switch (view.phase) {
    case 'choose_direction':
      return view.pendingAdvanceAfterDirection
        ? `${name} ตั้งทิศทางให้คนถัดไป`
        : `${name} เลือกทิศทาง Assam`;
    case 'roll':
      return `${name} ทอยลูกเต๋า`;
    case 'place_rug':
      return `${name} วางพรม`;
    case 'game_over':
      return 'เกมจบแล้ว';
  }
}

/** Seat that plays after the active one — the one a 'previous-player' direction is set for. */
function nextSeatName(view: MarrakechPlayerView): string | null {
  const order = view.playerOrder;
  const idx = order.indexOf(view.activePlayerId);
  if (idx < 0) return null;
  for (let i = 1; i <= order.length; i++) {
    const id = order[(idx + i) % order.length];
    const seat = view.players.find((p) => p.id === id);
    if (seat && !seat.eliminated) return seat.name;
  }
  return null;
}

export function MarrakechGame({ gameState, myId, sendAction, onLeave, onRestart }: Props) {
  const view = gameState;
  const isMe = view.activePlayerId === myId && view.canAct;
  useYourTurnToast(isMe, view.phase !== 'game_over');

  const [selectedCell, setSelectedCell] = useState<MarrakechCell | null>(null);
  const [assamWalk, setAssamWalk] = useState<AssamWalk | null>(null);
  /** Walk held back until the die animation settles. */
  const [pendingWalk, setPendingWalk] = useState<AssamWalk | null>(null);
  /** Dirhams, neutralized rugs, and the payment line stay put until the walk lands. */
  const [scoreHold, setScoreHold] = useState<ScoreHold | null>(null);
  const [dieRollToken, setDieRollToken] = useState(0);
  /**
   * Roll + pose we have already reacted to. Kept in state, not a ref, so a fresh
   * roll is caught during render: an effect would let one frame paint with Assam
   * already teleported to his landing square and the placement cells lit up.
   */
  const [seenRoll, setSeenRoll] = useState<{ roll: number | null; assam: MarrakechAssam }>(() => ({
    roll: view.lastRoll,
    assam: view.assam,
  }));
  /** Last painted purses/rugs. Read when a roll arrives so the hold is the pre-payment picture. */
  const presentedRef = useRef<ScoreHold>(presentationOf(view));

  if (view.lastRoll !== seenRoll.roll || view.assam !== seenRoll.assam) {
    const prev = seenRoll;
    setSeenRoll({ roll: view.lastRoll, assam: view.assam });
    if (view.lastRoll != null && view.lastRoll !== prev.roll) {
      const token = dieRollToken + 1;
      setDieRollToken(token);
      setPendingWalk(
        assamMoveMatches(prev.assam, view.lastRoll, view.assam)
          ? { from: prev.assam, steps: view.lastRoll, token }
          : null,
      );
      // Payment (and a possible game-over score) is already in this view. Keep the
      // previous purses on screen until Assam finishes walking onto the rug.
      if (view.lastPayment) setScoreHold(presentedRef.current);
    }
  }

  useEffect(() => {
    if (scoreHold) return;
    presentedRef.current = presentationOf(view);
  }, [scoreHold, view]);

  const [turnOffset, setTurnOffset] = useState<TurnOffset>(0);
  const [baselineFacing, setBaselineFacing] = useState<MarrakechFacing>(view.assam.facing);
  const [pendingAutoRoll, setPendingAutoRoll] = useState(false);
  const paymentSeenRef = useRef(false);
  const paymentKeyRef = useRef('');
  const pendingPaymentRef = useRef<MarrakechPaymentEvent | null>(null);
  /** The tribute just paid: a notice, and the rug area it was paid for. */
  const [tribute, setTribute] = useState<Tribute | null>(null);
  const [payoutInFlight, setPayoutInFlight] = useState(false);

  useEffect(() => {
    if (!tribute) return;
    const t = window.setTimeout(() => setTribute(null), TRIBUTE_MS);
    return () => window.clearTimeout(t);
  }, [tribute]);

  useEffect(() => {
    if (!payoutInFlight) return;
    const t = window.setTimeout(() => setPayoutInFlight(false), PAYOUT_MS);
    return () => window.clearTimeout(t);
  }, [payoutInFlight]);

  // Reset rotate preview when entering choose_direction (or Assam facing updates from server).
  useEffect(() => {
    if (view.phase !== 'choose_direction') {
      setTurnOffset(0);
      return;
    }
    setTurnOffset(0);
    setBaselineFacing(view.assam.facing);
  }, [view.phase, view.assam.facing, view.activePlayerId]);

  // Queue the tribute announcement for when Assam lands on another player's rug.
  useEffect(() => {
    const payment = view.lastPayment;
    if (!paymentSeenRef.current) {
      paymentSeenRef.current = true;
      paymentKeyRef.current = payment ? paymentKey(payment) : '';
      return;
    }
    if (!payment) return;
    const key = paymentKey(payment);
    if (key === paymentKeyRef.current) return;
    paymentKeyRef.current = key;
    pendingPaymentRef.current = payment;
  }, [view.lastPayment]);

  const announcePayment = () => {
    const payment = pendingPaymentRef.current;
    if (!payment) return;
    pendingPaymentRef.current = null;
    setTribute({
      payment,
      cells: connectedColorArea(view.rugs, view.assam.cell)?.cells ?? [],
    });
    setPayoutInFlight(true);
  };

  const finishRollPresentation = () => {
    setScoreHold(null);
    announcePayment();
  };

  const onDieSettled = () => {
    setPendingWalk(null);
    if (pendingWalk) {
      setAssamWalk(pendingWalk);
      return;
    }
    finishRollPresentation();
  };

  const onAssamWalkComplete = (token: number) => {
    // A walk cut short by a newer one still reports back; don't clear the newer walk.
    if (assamWalk && assamWalk.token !== token) return;
    setAssamWalk(null);
    finishRollPresentation();
  };

  // After set-direction in self mode, auto-fire roll once the view reaches roll + canAct.
  useEffect(() => {
    if (!pendingAutoRoll) return;
    if (view.phase === 'roll' && view.activePlayerId === myId && view.canAct) {
      setPendingAutoRoll(false);
      sendAction({ type: 'roll-die' });
      return;
    }
    if (view.phase !== 'choose_direction' && view.phase !== 'roll') {
      setPendingAutoRoll(false);
    }
  }, [pendingAutoRoll, view.phase, view.activePlayerId, view.canAct, myId, sendAction]);

  const send = (action: MarrakechAction) => sendAction(action);

  const previewFacing = useMemo(
    () => rotateFacing(baselineFacing, offsetToTurn(turnOffset)),
    [baselineFacing, turnOffset],
  );

  // Hold Assam at the pre-roll pose while the die tumbles, so he only walks after it lands.
  const displayAssam: MarrakechAssam = pendingWalk
    ? pendingWalk.from
    : isMe && view.phase === 'choose_direction'
      ? { ...view.assam, facing: previewFacing }
      : view.assam;

  /** Die tumbling or Assam mid-walk — don't offer placements at a square he hasn't reached. */
  const assamBusy = pendingWalk != null || assamWalk != null;
  /** Payment is already resolved on the server; keep hands off until that animation ends. */
  const inputLocked = assamBusy || scoreHold != null;

  const highlightCells = useMemo(() => {
    if (!isMe || view.phase !== 'place_rug' || inputLocked) return [];
    if (selectedCell != null) return [];
    const set = new Set<MarrakechCell>();
    for (const [a, b] of view.legalPlacements) {
      // Prefer cells adjacent to Assam as first-click targets
      if (a !== view.assam.cell) set.add(a);
      if (b !== view.assam.cell) set.add(b);
    }
    // Narrow to cells that share an edge with Assam
    const ar = Math.floor(view.assam.cell / 7);
    const ac = view.assam.cell % 7;
    return [...set].filter((c) => {
      const r = Math.floor(c / 7);
      const col = c % 7;
      return Math.abs(r - ar) + Math.abs(col - ac) === 1;
    });
  }, [isMe, view.phase, view.legalPlacements, view.assam.cell, selectedCell, inputLocked]);

  const partnerCells = useMemo(() => {
    if (selectedCell == null || view.phase !== 'place_rug') return [];
    const partners = new Set<MarrakechCell>();
    for (const [a, b] of view.legalPlacements) {
      if (a === selectedCell) partners.add(b);
      if (b === selectedCell) partners.add(a);
    }
    return [...partners];
  }, [selectedCell, view.legalPlacements, view.phase]);

  const shownPlayers = scoreHold?.players ?? view.players;
  const shownRugs = scoreHold?.rugs ?? view.rugs;
  const shown = useMemo(
    () => ({ rugs: shownRugs, players: shownPlayers }),
    [shownRugs, shownPlayers],
  );
  useMarrakechFlights(shown);

  const shownActiveId = scoreHold?.activePlayerId ?? view.activePlayerId;
  const activePlayer = shownPlayers.find((p) => p.id === shownActiveId) ?? null;
  /** The die is still tumbling or Assam still walking: the turn has not reached the rug yet. */
  const shownPhase =
    pendingWalk || assamWalk
      ? 'roll'
      : scoreHold && view.phase === 'game_over'
        ? scoreHold.phase
        : view.phase;

  const ghostPlacement: MarrakechRugCells | null =
    selectedCell != null && partnerCells.length === 1
      ? ([selectedCell, partnerCells[0]!] as MarrakechRugCells)
      : null;

  const onCellClick = (cell: MarrakechCell) => {
    if (!isMe || view.phase !== 'place_rug' || inputLocked) return;
    if (selectedCell == null) {
      if (!highlightCells.includes(cell)) return;
      setSelectedCell(cell);
      return;
    }
    if (cell === selectedCell) {
      setSelectedCell(null);
      return;
    }
    if (!partnerCells.includes(cell)) return;
    const cells: MarrakechRugCells = [selectedCell, cell];
    setSelectedCell(null);
    send({ type: 'place-rug', cells });
  };

  const onRotate = (delta: -1 | 1) => {
    setTurnOffset((prev) => {
      const next = prev + delta;
      if (next < -1 || next > 1) return prev;
      return next as TurnOffset;
    });
  };

  const onAdvance = () => {
    if (!isMe || inputLocked) return;
    if (view.phase === 'roll') {
      send({ type: 'roll-die' });
      return;
    }
    if (view.phase !== 'choose_direction') return;
    const turn = offsetToTurn(turnOffset);
    if (!view.pendingAdvanceAfterDirection) {
      setPendingAutoRoll(true);
    }
    send({ type: 'set-direction', turn });
  };

  // Reset selection when phase changes
  useEffect(() => {
    if (view.phase !== 'place_rug') setSelectedCell(null);
  }, [view.phase]);

  const showGameOver = view.phase === 'game_over' && scoreHold == null && !payoutInFlight;
  const winners = new Set(view.result?.winners ?? []);
  const iWon = winners.has(myId);
  const colorsByPlayerId = Object.fromEntries(view.players.map((p) => [p.id, p.colors]));

  const myTurn = isMe && !inputLocked;
  const settingForNext = view.phase === 'choose_direction' && view.pendingAdvanceAfterDirection;
  const activeName = activePlayer?.name ?? 'ผู้เล่น';
  const nameOf = (id: string, fallback: string) =>
    id === myId ? 'คุณ' : (view.players.find((p) => p.id === id)?.name ?? fallback);

  let tone: TurnBannerTone = 'other';
  let turnText: string;
  if (showGameOver) {
    tone = 'waiting';
    turnText = 'เกมจบแล้ว';
  } else if (pendingWalk) {
    turnText = `${activeName} กำลังทอยเต๋า…`;
  } else if (assamWalk) {
    turnText = `${activeName} ทอยได้ ${assamWalk.steps} — Assam กำลังเดิน`;
  } else if (scoreHold) {
    turnText = `${activeName} เหยียบพรม — จ่ายค่าผ่านทาง`;
  } else if (myTurn) {
    tone = 'you';
    turnText =
      view.phase === 'choose_direction'
        ? settingForNext
          ? `ตาคุณ — ตั้งทิศ Assam ให้ ${nextSeatName(view) ?? 'คนถัดไป'}`
          : 'ตาคุณ — หันทิศ Assam แล้วทอยเต๋า'
        : view.phase === 'roll'
          ? 'ตาคุณ — ทอยเต๋า'
          : 'ตาคุณ — วางพรมติดกับ Assam';
  } else {
    turnText = phaseSubtitle(view);
  }

  let hint: ReactNode = null;
  let tray: ReactNode = null;
  let buttons: ReactNode = null;
  if (showGameOver) {
    hint = 'เกมจบแล้ว';
  } else if (inputLocked) {
    hint = pendingWalk ? 'กำลังทอยเต๋า…' : 'Assam กำลังเดิน…';
  } else if (view.phase === 'game_over') {
    hint = 'เกมจบแล้ว';
  } else if (myTurn && view.phase === 'choose_direction') {
    tray = (
      <>
        <span
          className="mk-compass"
          role="img"
          aria-label={`Assam หัน${MARRAKECH_FACING_LABEL[previewFacing]}`}
        >
          <ArrowUp
            size={20}
            className="mk-compass__arrow"
            style={{ transform: `rotate(${ASSAM_FACING_DEG[previewFacing]}deg)` }}
            aria-hidden
          />
        </span>
        <span className="mk-actions__facing">
          หัน{MARRAKECH_FACING_LABEL[previewFacing]}
          <span className="mk-actions__rule"> · ห้ามหันหลัง</span>
        </span>
      </>
    );
    buttons = (
      <>
        <Button
          variant="secondary"
          size="lg"
          className="mk-actions__turn"
          aria-label="หมุนทวนเข็มนาฬิกา"
          disabled={turnOffset <= -1 || pendingAutoRoll}
          onClick={() => onRotate(-1)}
        >
          <RotateCcw size={20} aria-hidden />
        </Button>
        <Button
          variant="secondary"
          size="lg"
          className="mk-actions__turn"
          aria-label="หมุนตามเข็มนาฬิกา"
          disabled={turnOffset >= 1 || pendingAutoRoll}
          onClick={() => onRotate(1)}
        >
          <RotateCw size={20} aria-hidden />
        </Button>
        <Button size="lg" disabled={pendingAutoRoll} onClick={onAdvance}>
          {settingForNext ? 'ยืนยันทิศทาง' : 'ทอยเต๋า'}
        </Button>
      </>
    );
  } else if (myTurn && view.phase === 'roll') {
    hint = 'ทอยเต๋าให้ Assam เดิน';
    buttons = (
      <Button size="lg" disabled={pendingAutoRoll} onClick={onAdvance}>
        ทอยเต๋า
      </Button>
    );
  } else if (myTurn && view.phase === 'place_rug') {
    hint =
      selectedCell == null ? 'แตะช่องที่ติดกับ Assam เพื่อเริ่มวางพรม' : 'แตะช่องคู่เพื่อวางพรม';
    buttons =
      selectedCell != null ? (
        <Button variant="secondary" size="lg" onClick={() => setSelectedCell(null)}>
          ยกเลิก
        </Button>
      ) : null;
  } else {
    hint = `รอ ${activeName}…`;
  }

  return (
    <>
      <GameTable
        className="mk-page"
        topBar={
          <GameTopBar
            title="Marrakech"
            meta={pendingWalk ? 'กำลังทอยเต๋า…' : (scoreHold?.lastEvent ?? view.lastEvent)}
            turn={<TurnBanner tone={tone}>{turnText}</TurnBanner>}
            steps={
              <TurnSteps
                current={showGameOver ? null : shownPhase}
                steps={[
                  { id: 'choose_direction', label: 'หันทิศ Assam' },
                  { id: 'roll', label: 'ทอยเต๋า' },
                  { id: 'place_rug', label: 'วางพรม' },
                ]}
              />
            }
            onLeave={onLeave}
            onRestart={onRestart}
          />
        }
        seats={
          <MarrakechSeats
            players={shownPlayers}
            myId={myId}
            activePlayerId={shownActiveId}
            gameOver={showGameOver}
          />
        }
        notice={
          tribute ? (
            <Notice onDismiss={() => setTribute(null)}>
              {nameOf(tribute.payment.fromId, 'ผู้เล่น')} จ่าย{' '}
              <strong>{tribute.payment.amount} Dirham</strong> ให้{' '}
              {nameOf(tribute.payment.toId, 'เจ้าของพรม')} — เหยียบพรม {tribute.payment.areaSize}{' '}
              ช่อง
            </Notice>
          ) : undefined
        }
        actions={
          <ActionBar
            className="mk-actions"
            hint={hint}
            tray={tray}
            inline
            steady
            ariaLabel="การกระทำในตานี้"
          >
            {buttons}
          </ActionBar>
        }
      >
        <div className="mk-fit">
          <div className="mk-stage">
            <MarrakechBoard
              rugs={shownRugs}
              assam={displayAssam}
              assamWalk={assamWalk}
              onAssamWalkComplete={onAssamWalkComplete}
              highlightCells={highlightCells}
              partnerCells={partnerCells}
              selectedCell={selectedCell}
              onCellClick={
                isMe && view.phase === 'place_rug' && !inputLocked ? onCellClick : undefined
              }
              ghostPlacement={ghostPlacement}
              ghostColor={view.nextPlaceColor}
              tributeCells={tribute?.cells}
            />
            <MarrakechTray
              phase={shownPhase}
              lastRoll={pendingWalk ? null : view.lastRoll}
              rugColor={activePlayer?.nextColor ?? view.nextPlaceColor}
              rugsRemaining={activePlayer?.rugsRemaining ?? 0}
              die={
                <SlipperDie
                  value={view.lastRoll}
                  rollToken={dieRollToken}
                  onRollEnd={onDieSettled}
                />
              }
            />
          </div>
        </div>
      </GameTable>

      {showGameOver ? (
        <GameOverModal
          titleId={GAME_OVER_TITLE_ID}
          onLeave={onLeave}
          onRestart={onRestart}
          tone={iWon ? 'win' : 'default'}
          panelClassName="mk-game-over-modal"
        >
          <MarrakechGameOverBody
            titleId={GAME_OVER_TITLE_ID}
            iWon={iWon}
            reason={view.result?.reason}
            scores={view.scores ?? []}
            winners={winners}
            myId={myId}
            colorsByPlayerId={colorsByPlayerId}
          />
        </GameOverModal>
      ) : null}
    </>
  );
}
