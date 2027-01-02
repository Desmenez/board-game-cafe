import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import type {
  CryptAction,
  CryptPileView,
  CryptPlayerColor,
  CryptPlayerView,
  CryptTreasureType,
  CryptViewPlacedDie,
  CryptViewSlot,
} from 'shared';
import { CRYPT_ROUND_STEPS, CRYPT_TITLE, CRYPT_TYPE_LABEL_TH } from 'shared';
import {
  ActionBar,
  GameDialog,
  GameTable,
  GameTopBar,
  SeatList,
  Sheet,
  Standings,
  TurnBanner,
  TurnSteps,
  type TurnBannerTone,
} from '../../components/game-kit';
import { GameOverModal } from '../../components/game-shell';
import { Button } from '../../components/ui';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import {
  cryptBackUrl,
  cryptCollectorUrl,
  cryptFirstPlayerUrl,
  cryptImageForKey,
  cryptLastPlayerUrl,
  cryptTreasureUrl,
} from './art';
import { CRYPT_COLLECTOR_ABILITY_TH, cryptCollectorTitle } from './labels';
import './crypt.css';

const GAME_OVER_TITLE_ID = 'crypt-game-over-title';
const FACES = [1, 2, 3, 4, 5, 6] as const;
const MAX_FACE = 6;
/** How long a finished round stays on the table before the next one shows. */
const RECAP_MS = 6000;

type Props = {
  gameState: CryptPlayerView;
  myId: string;
  sendAction: (action: unknown) => void;
  onLeave: () => void;
  onRestart?: () => void;
};

function DieFace({
  color,
  value,
  exhausted,
  ok,
  next,
}: {
  color: CryptPlayerColor;
  value: number;
  exhausted?: boolean;
  ok?: boolean;
  /** The die about to be rolled. */
  next?: boolean;
}) {
  return (
    <span
      className={[
        'crypt-die',
        `crypt-die--${color}`,
        exhausted ? 'crypt-die--exhausted' : '',
        ok ? 'crypt-die--ok' : '',
        next ? 'crypt-die--next' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      aria-label={`หน้า ${value}${exhausted ? ' · หมดแรง' : ok ? ' · รอด' : ''}`}
    >
      <span className="crypt-die__value">{value}</span>
    </span>
  );
}

function PileCards({ pile }: { pile: CryptPileView }) {
  const hidden = pile.faceDownMine ? 0 : pile.faceDownCount;
  return (
    <div className="crypt-pile__cards">
      {[...(pile.faceDownMine ?? []), ...pile.faceUp].map((c) => (
        <img
          key={c.id}
          src={cryptTreasureUrl(c.publicId)}
          alt={`${CRYPT_TYPE_LABEL_TH[pile.type]} ค่า ${c.value}`}
        />
      ))}
      {Array.from({ length: hidden }, (_, i) => (
        <img
          key={`hidden-${i}`}
          src={cryptBackUrl(pile.type)}
          alt={`${CRYPT_TYPE_LABEL_TH[pile.type]} คว่ำ`}
        />
      ))}
    </div>
  );
}

/** Cheapest way to take a card: fewest dice, then the lowest face that beats `toBeat`. */
function cheapestBid(toBeat: number, maxDice: number): { effort: number; count: number } {
  if (toBeat === 0) return { effort: 3, count: 1 };
  for (let count = 1; count <= maxDice; count += 1) {
    const effort = Math.floor(toBeat / count) + 1;
    if (effort <= MAX_FACE) return { effort, count };
  }
  return { effort: MAX_FACE, count: Math.max(1, maxDice) };
}

function secondsUntil(ms: number): number {
  return Math.max(0, Math.ceil((ms - Date.now()) / 1000));
}

function Countdown({ endsAtMs }: { endsAtMs: number }) {
  const [left, setLeft] = useState(() => secondsUntil(endsAtMs));
  useEffect(() => {
    setLeft(secondsUntil(endsAtMs));
    const timer = window.setInterval(() => setLeft(secondsUntil(endsAtMs)), 500);
    return () => window.clearInterval(timer);
  }, [endsAtMs]);
  return <>เหลือ {left} วินาที</>;
}

type PickCard = { id: string; value: number; publicId: string };

/** Treasure cards to choose from inside a dialog. */
function CardPicker({
  label,
  cards,
  picked,
  onPick,
}: {
  label: string;
  cards: PickCard[];
  picked: string[];
  onPick: (id: string) => void;
}) {
  return (
    <div className="crypt-pick-row" role="group" aria-label={label}>
      {cards.map((c) => (
        <button
          key={c.id}
          type="button"
          className={`crypt-card crypt-card--selectable${picked.includes(c.id) ? ' crypt-card--selected' : ''}`}
          aria-pressed={picked.includes(c.id)}
          onClick={() => onPick(c.id)}
        >
          <img src={cryptTreasureUrl(c.publicId)} alt={`${label} ค่า ${c.value}`} />
        </button>
      ))}
    </div>
  );
}

const togglePair = (id: string) => (prev: string[]) => {
  if (prev.includes(id)) return prev.filter((x) => x !== id);
  return prev.length >= 2 ? [prev[1]!, id] : [...prev, id];
};

export function CryptGame({ gameState: view, myId, sendAction, onLeave, onRestart }: Props) {
  const gameOver = view.phase === 'game_over';
  const me = view.players.find((p) => p.id === myId);
  const active = view.players.find((p) => p.id === view.currentPlayerId);
  const nameOf = (id: string) => view.players.find((p) => p.id === id)?.name ?? '…';
  const tiebreak = view.tiebreak;
  const iRollTiebreak =
    view.phase === 'tiebreak' &&
    Boolean(tiebreak?.contenders.includes(myId)) &&
    (tiebreak?.diceByPlayer[myId] ?? []).length === 0;
  // Every tied player may roll at once, so the tie-break does not go by `currentPlayerId`.
  const isMyTurn = view.phase === 'tiebreak' ? iRollTiebreak : view.currentPlayerId === myId;
  const awaitingIdol = Boolean(view.pendingIdolADieId) && isMyTurn;

  const send = (action: CryptAction) => sendAction(action);

  const [selectedCrypt, setSelectedCrypt] = useState<number | null>(null);
  const [effort, setEffort] = useState(3);
  const [dieCount, setDieCount] = useState(1);
  const [idolPick, setIdolPick] = useState<string | null>(null);
  const [remainsOpen, setRemainsOpen] = useState(false);
  const [remainsPick, setRemainsPick] = useState<string[]>([]);
  const [manuscriptOpen, setManuscriptOpen] = useState(false);
  const [manuscriptPick, setManuscriptPick] = useState<string | null>(null);
  const [potteryPick, setPotteryPick] = useState<string[]>([]);
  const [potteryTarget, setPotteryTarget] = useState<number | null>(null);
  const [pilesOf, setPilesOf] = useState<string | null>(null);
  const [collectorOpen, setCollectorOpen] = useState<CryptTreasureType | null>(null);

  // A choice lasts until the turn moves on, not until some other player uses a power.
  const turnKey = `${view.phase}|${view.currentPlayerId}|${view.roundIndex}|${view.rollQueueIndex}|${view.dispatchIsLastPlayerTurn}`;
  const [localKey, setLocalKey] = useState(turnKey);
  if (localKey !== turnKey) {
    setLocalKey(turnKey);
    setSelectedCrypt(null);
    setIdolPick(null);
    setPotteryPick([]);
    setPotteryTarget(null);
  }

  // The server clears the table the moment the last die lands; hold that round on screen.
  const lastRoundIndex = view.lastRound?.roundIndex ?? -1;
  const [seenRound, setSeenRound] = useState(lastRoundIndex);
  if (lastRoundIndex < seenRound) setSeenRound(lastRoundIndex);
  const recap = lastRoundIndex > seenRound ? view.lastRound : null;
  useEffect(() => {
    if (lastRoundIndex <= seenRound) return;
    const timer = window.setTimeout(() => setSeenRound(lastRoundIndex), RECAP_MS);
    return () => window.clearTimeout(timer);
  }, [lastRoundIndex, seenRound]);

  useYourTurnToast(isMyTurn, !gameOver);

  useEffect(() => {
    if (view.phase !== 'pottery_b' || !view.potteryBEndsAtMs) return;
    const delay = Math.max(0, view.potteryBEndsAtMs - Date.now() + 50);
    if (view.potteryBCurrentId === myId) {
      const t = window.setTimeout(() => sendAction({ type: 'pottery-b-skip' }), delay);
      return () => window.clearTimeout(t);
    }
    const endsAt = view.potteryBEndsAtMs;
    const t = window.setTimeout(() => {
      if (Date.now() >= endsAt) sendAction({ type: 'pottery-b-timeout' });
    }, delay);
    return () => window.clearTimeout(t);
  }, [view.phase, view.potteryBEndsAtMs, view.potteryBCurrentId, myId, sendAction]);

  let tone: TurnBannerTone = isMyTurn ? 'you' : 'other';
  let turnText = '';
  if (recap) {
    tone = 'waiting';
    turnText = `จบรอบ ${recap.roundIndex + 1} — เก็บสมบัติ`;
  } else if (gameOver) {
    tone = 'waiting';
    turnText = 'เกมจบแล้ว';
  } else if (view.phase === 'tiebreak') {
    turnText = isMyTurn ? 'คะแนนเสมอ — ทอยตัดสิน' : `รอ ${active?.name ?? '…'} ทอยตัดสิน`;
  } else if (view.phase === 'pottery_b') {
    turnText = isMyTurn
      ? 'ตาของคุณ — ใช้เครื่องปั้นไหม?'
      : `รอ ${active?.name ?? '…'} — ใช้เครื่องปั้นไหม`;
  } else if (view.phase === 'dispatch') {
    turnText = !isMyTurn
      ? `ตาของ ${active?.name ?? '…'} — วางคนรับใช้`
      : view.dispatchIsLastPlayerTurn
        ? 'ตาสุดท้าย — วางได้ใบเดียว'
        : 'ตาของคุณ — วางคนรับใช้';
  } else if (awaitingIdol) {
    turnText = 'หมดแรง — ใช้รูปปั้นทอยใหม่ไหม?';
  } else {
    turnText = isMyTurn ? 'ตาของคุณ — ทอยเต๋า' : `ตาของ ${active?.name ?? '…'} — ทอยเต๋า`;
  }

  const dispatching = view.phase === 'dispatch' && isMyTurn && !recap;
  const placements = view.pendingPlacements;
  const availableDice = view.myDice.filter((d) => d.location === 'available');

  const ownedBySlot = (slot: CryptViewSlot) => slot.dice.some((d) => d.ownerId === myId);
  const totalToBeat = (slot: CryptViewSlot) => slot.dice.reduce((s, d) => s + d.effort, 0);
  /** Dice still free for this card. Re-placing on a card, or the one-card turn, frees its dice. */
  const diceFor = (cryptIndex: number) =>
    availableDice.filter(
      (d) =>
        view.dispatchIsLastPlayerTurn ||
        !placements.some((p) => p.dieId === d.id && p.cryptIndex !== cryptIndex),
    );

  const selectedSlot =
    dispatching && selectedCrypt != null
      ? (view.crypt.find((s) => s.index === selectedCrypt) ?? null)
      : null;
  const toBeat = selectedSlot ? totalToBeat(selectedSlot) : 0;
  const usable = selectedSlot ? diceFor(selectedSlot.index) : [];
  const count = Math.min(dieCount, usable.length);
  const myTotal = effort * count;
  const canPlace = count > 0 && myTotal > toBeat;
  const otherPlacements = view.dispatchIsLastPlayerTurn
    ? []
    : placements.filter((p) => p.cryptIndex !== selectedCrypt);
  const endsTurn =
    view.dispatchIsLastPlayerTurn || otherPlacements.length + count >= availableDice.length;

  const selectSlot = (slot: CryptViewSlot) => {
    const bid = cheapestBid(totalToBeat(slot), diceFor(slot.index).length);
    setSelectedCrypt(slot.index);
    setEffort(bid.effort);
    setDieCount(bid.count);
  };

  const placeOnSelected = () => {
    if (!selectedSlot || !canPlace) return;
    const next = [
      ...otherPlacements,
      ...usable
        .slice(0, count)
        .map((d) => ({ dieId: d.id, cryptIndex: selectedSlot.index, effort })),
    ];
    send({ type: 'dispatch-set', placements: next });
    if (endsTurn) send({ type: 'dispatch-confirm' });
    setSelectedCrypt(null);
  };

  const myFaceDown = (type: CryptTreasureType): PickCard[] =>
    me?.piles.find((p) => p.type === type)?.faceDownMine ?? [];
  const pileCount = (type: CryptTreasureType) => {
    const pile = me?.piles.find((p) => p.type === type);
    return pile ? pile.faceDownCount + pile.faceUp.length : 0;
  };

  // The server refuses the anytime powers while the viewer still has a die to roll.
  const midRoll = view.phase === 'roll' && isMyTurn && !awaitingIdol;
  const canRemains = Boolean(me?.canRemainsA) && !midRoll && !recap;
  const canManuscript =
    Boolean(me?.canManuscriptB) && !midRoll && !recap && !view.manuscriptPeek?.length;
  const openRemains = () => {
    setCollectorOpen(null);
    setRemainsPick([]);
    setRemainsOpen(true);
  };
  const openManuscript = () => {
    setCollectorOpen(null);
    setManuscriptPick(null);
    setManuscriptOpen(true);
  };

  const collectorUsable = (type: CryptTreasureType): boolean => {
    if (type === 'idol') return awaitingIdol && Boolean(me?.canIdolA);
    if (type === 'pottery') return Boolean(me?.canPotteryB) && !recap;
    if (type === 'remains') return canRemains;
    if (type === 'manuscript') return canManuscript;
    return false;
  };

  const openCollector = view.collectors.find((c) => c.type === collectorOpen) ?? null;
  const openCollectorPile = me?.piles.find((p) => p.type === collectorOpen);
  const pilesPlayer = view.players.find((p) => p.id === pilesOf) ?? null;
  const rollingDie = view.rollingDieId ? view.dice.find((d) => d.id === view.rollingDieId) : null;
  const pendingIdolDie = awaitingIdol ? rollingDie : null;
  const idolCards = myFaceDown('idol');
  const pickedIdol =
    idolCards.length === 1
      ? idolCards[0]!.id
      : idolCards.some((c) => c.id === idolPick)
        ? idolPick
        : null;

  const renderDie = (d: CryptViewPlacedDie, showRolls: boolean) => {
    const rolled = showRolls && d.rollResult != null;
    return (
      <DieFace
        key={d.dieId}
        color={d.color}
        value={rolled ? d.rollResult! : d.effort}
        exhausted={rolled && d.exhausted}
        ok={rolled && !d.exhausted}
        next={showRolls && !recap && d.dieId === view.rollingDieId}
      />
    );
  };

  const renderSlotDice = (slot: CryptViewSlot): ReactNode => {
    const mine = recap ? [] : placements.filter((p) => p.cryptIndex === slot.index);
    if (mine.length > 0 && me) {
      return (
        <>
          <div className="crypt-card-dice__faces">
            {mine.map((p) => (
              <DieFace key={p.dieId} color={me.color} value={p.effort} />
            ))}
          </div>
          <span className="crypt-slot-total">รวม {mine.reduce((s, p) => s + p.effort, 0)}</span>
        </>
      );
    }
    const first = slot.dice[0];
    if (!first) return null;
    const showRolls = recap != null || view.phase === 'roll';
    return (
      <>
        <div className="crypt-card-dice__faces">
          {slot.dice.map((d) => renderDie(d, showRolls))}
        </div>
        {/* One card holds one player's dice, all on the same face. */}
        <span className="crypt-slot-total">
          {showRolls ? `ต้อง ${first.effort}+` : `รวม ${totalToBeat(slot)}`}
        </span>
      </>
    );
  };

  const captionFor = (slot: CryptViewSlot, ownerId: string | null): string => {
    if (recap) {
      if (!ownerId) return 'ไม่มีใครเก็บ';
      return ownerId === myId ? 'คุณเก็บได้' : `${nameOf(ownerId)} เก็บได้`;
    }
    const holder = slot.dice[0]?.ownerId;
    if (!holder) return '';
    return holder === myId ? 'ของคุณ' : nameOf(holder);
  };

  const tableSlots: Array<CryptViewSlot & { ownerId: string | null }> = recap
    ? recap.slots
    : view.crypt.map((slot) => ({ ...slot, ownerId: null }));
  const gridStyle = {
    '--crypt-n': Math.max(1, tableSlots.length),
    '--crypt-half': Math.max(1, Math.ceil(tableSlots.length / 2)),
  } as CSSProperties;

  let hint: string | undefined;
  if (recap) {
    hint = 'ผลการทอยของรอบที่แล้ว';
  } else if (dispatching) {
    if (selectedSlot) {
      hint =
        count === 0
          ? 'เต๋าวางครบแล้ว — ยกเลิกแล้วกดล้างเพื่อวางใหม่'
          : toBeat > 0
            ? canPlace
              ? `รวม ${myTotal} ชนะ ${toBeat} · ต้องทอยได้ ${effort} ขึ้นไปไม่งั้นหมดแรง`
              : `รวม ${myTotal} — ต้องมากกว่า ${toBeat}`
            : `รวม ${myTotal} · ต้องทอยได้ ${effort} ขึ้นไปไม่งั้นหมดแรง`;
    } else if (placements.length > 0) {
      hint = `วางแล้ว ${placements.length} ลูก — แตะใบอื่นเพื่อวางเพิ่ม หรือจบตา`;
    } else if (availableDice.length === 0) {
      hint = 'ไม่มีเต๋าพร้อมใช้ — ข้ามตานี้เพื่อพักฟื้น';
    } else {
      hint = `แตะสมบัติที่อยากได้ · มีเต๋า ${availableDice.length} ลูก`;
    }
  } else if (midRoll && rollingDie) {
    hint = `ทอยได้ ${rollingDie.effort ?? '—'} ขึ้นไป = รอด · ต่ำกว่านั้นเต๋าหมดแรง`;
  } else if (iRollTiebreak) {
    hint = `ทอยเต๋าที่เหลือ ${availableDice.length} ลูก ผลรวมสูงสุดชนะ`;
  } else if (!isMyTurn && !gameOver) {
    hint = 'แตะผู้เล่นเพื่อดูสมบัติ · แตะนักสะสมเพื่ออ่านความสามารถ';
  }

  const showResults = gameOver && !recap;
  const showPower = !gameOver && !selectedSlot;

  return (
    <>
      <GameTable
        className="crypt-page"
        topBar={
          <GameTopBar
            title={CRYPT_TITLE}
            meta={`รอบ ${(recap?.roundIndex ?? view.roundIndex) + 1}/${view.totalRounds} · สำรับ ${view.deckCount}`}
            turn={<TurnBanner tone={tone}>{turnText}</TurnBanner>}
            steps={
              <TurnSteps
                className="crypt-steps"
                label="ลำดับในหนึ่งรอบ"
                current={
                  recap ? 'collect' : gameOver || view.phase === 'tiebreak' ? null : view.roundStep
                }
                steps={CRYPT_ROUND_STEPS.filter(
                  (s) =>
                    s.id !== 'pottery_b' ||
                    view.collectors.some((c) => c.type === 'pottery' && c.side === 'B'),
                )}
              />
            }
            onLeave={onLeave}
            onRestart={onRestart}
          />
        }
        seats={
          <SeatList
            myId={myId}
            seats={view.players.map((p) => {
              const placed = Math.max(0, 3 - p.availableDice - p.exhaustedDice);
              return {
                id: p.id,
                name: p.name,
                active: !gameOver && !recap && p.id === view.currentPlayerId,
                onClick: () => setPilesOf(p.id),
                status: `พร้อม ${p.availableDice} ลูก`,
                trailing: (
                  <span className="crypt-seat-extras">
                    {p.isFirstPlayer ? (
                      <img
                        className="crypt-badge"
                        src={cryptFirstPlayerUrl}
                        alt="ผู้เล่นคนแรก"
                        title="ผู้เล่นคนแรก"
                      />
                    ) : null}
                    {p.isLastPlayer && !p.isFirstPlayer ? (
                      <img
                        className="crypt-badge"
                        src={cryptLastPlayerUrl}
                        alt="ผู้เล่นคนสุดท้าย"
                        title="ผู้เล่นคนสุดท้าย"
                      />
                    ) : null}
                    <span
                      className="crypt-pips"
                      role="img"
                      aria-label={`เต๋าพร้อม ${p.availableDice} วางอยู่ ${placed} หมดแรง ${p.exhaustedDice}`}
                    >
                      {[
                        ...Array<string>(p.availableDice).fill('ready'),
                        ...Array<string>(placed).fill('placed'),
                        ...Array<string>(p.exhaustedDice).fill('spent'),
                      ].map((state, i) => (
                        <span
                          key={i}
                          className={`crypt-pip crypt-die--${p.color}`}
                          data-state={state}
                        />
                      ))}
                    </span>
                    <span className="crypt-seat-count" title="จำนวนสมบัติ">
                      {p.treasureCount}
                      <span> ใบ</span>
                    </span>
                  </span>
                ),
              };
            })}
          />
        }
        actions={
          <ActionBar
            steady
            hint={hint}
            tray={
              selectedSlot && count > 0 ? (
                <div className="crypt-bid">
                  <div className="crypt-bid__group" role="group" aria-label="หน้าเต๋า">
                    <span className="crypt-bid__label">หน้าเต๋า</span>
                    {FACES.map((n) => (
                      <button
                        key={n}
                        type="button"
                        className="crypt-bid__btn"
                        aria-pressed={effort === n}
                        onClick={() => setEffort(n)}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                  <div className="crypt-bid__group" role="group" aria-label="จำนวนลูกเต๋า">
                    <span className="crypt-bid__label">กี่ลูก</span>
                    {usable.map((d, i) => (
                      <button
                        key={d.id}
                        type="button"
                        className="crypt-bid__btn"
                        aria-pressed={count === i + 1}
                        onClick={() => setDieCount(i + 1)}
                      >
                        ×{i + 1}
                      </button>
                    ))}
                  </div>
                </div>
              ) : undefined
            }
          >
            {recap ? (
              <Button type="button" size="lg" onClick={() => setSeenRound(lastRoundIndex)}>
                ต่อไป
              </Button>
            ) : null}
            {showPower && canRemains ? (
              <Button type="button" variant="secondary" size="lg" onClick={openRemains}>
                ใช้ซาก: คืนเต๋า
              </Button>
            ) : null}
            {showPower && canManuscript ? (
              <Button type="button" variant="secondary" size="lg" onClick={openManuscript}>
                ใช้คัมภีร์: แอบดู
              </Button>
            ) : null}
            {selectedSlot ? (
              <>
                <Button
                  type="button"
                  variant="secondary"
                  size="lg"
                  onClick={() => setSelectedCrypt(null)}
                >
                  ยกเลิก
                </Button>
                <Button type="button" size="lg" disabled={!canPlace} onClick={placeOnSelected}>
                  {endsTurn ? 'วางแล้วจบตา' : 'วาง'}
                </Button>
              </>
            ) : null}
            {dispatching && !selectedSlot && placements.length > 0 ? (
              <>
                <Button
                  type="button"
                  variant="secondary"
                  size="lg"
                  onClick={() => send({ type: 'dispatch-set', placements: [] })}
                >
                  ล้าง
                </Button>
                <Button type="button" size="lg" onClick={() => send({ type: 'dispatch-confirm' })}>
                  จบตา
                </Button>
              </>
            ) : null}
            {dispatching && !selectedSlot && placements.length === 0 ? (
              <Button
                type="button"
                variant="secondary"
                size="lg"
                onClick={() => send({ type: 'dispatch-pass' })}
              >
                ไม่วาง ข้ามตานี้
              </Button>
            ) : null}
            {midRoll && !recap ? (
              <Button type="button" size="lg" onClick={() => send({ type: 'roll-die' })}>
                ทอยเต๋า
              </Button>
            ) : null}
            {iRollTiebreak && !recap ? (
              <Button type="button" size="lg" onClick={() => send({ type: 'tiebreak-roll' })}>
                ทอยตัดสิน
              </Button>
            ) : null}
          </ActionBar>
        }
      >
        <div className="crypt-table" data-bidding={selectedSlot != null || undefined}>
          {tableSlots.length > 0 ? (
            <section className="crypt-treasures" style={gridStyle} aria-label="สมบัติในสุสาน">
              {tableSlots.map((slot) => {
                const owned = ownedBySlot(slot);
                const selectable = dispatching && !owned && availableDice.length > 0;
                const selected = selectedSlot?.index === slot.index;
                const overlayDice = renderSlotDice(slot);
                const peeked = !slot.card.faceUp && slot.card.value != null;
                return (
                  <div
                    key={slot.index}
                    className="crypt-slot"
                    data-dim={(recap != null && slot.ownerId == null) || undefined}
                  >
                    <button
                      type="button"
                      className={`crypt-card${selectable ? ' crypt-card--selectable' : ''}${selected ? ' crypt-card--selected' : ''}`}
                      disabled={!selectable}
                      aria-pressed={selectable ? selected : undefined}
                      onClick={() => selectSlot(slot)}
                      aria-label={`${CRYPT_TYPE_LABEL_TH[slot.card.type]}${slot.card.value != null ? ` ค่า ${slot.card.value}` : ' คว่ำ'}`}
                    >
                      <img src={cryptImageForKey(slot.card.imageKey)} alt="" />
                      {peeked ? <span className="crypt-peek-tag">คุณเห็นคนเดียว</span> : null}
                      {overlayDice ? <div className="crypt-card-dice">{overlayDice}</div> : null}
                    </button>
                    <p className="crypt-slot__caption">{captionFor(slot, slot.ownerId)}</p>
                  </div>
                );
              })}
            </section>
          ) : tiebreak ? (
            <section className="crypt-tiebreak" aria-label="ทอยตัดสินเสมอ">
              <h3>
                {tiebreak.round > 1 ? `ยังเสมอ — ทอยใหม่ครั้งที่ ${tiebreak.round}` : 'ทอยตัดสิน'}
              </h3>
              {tiebreak.contenders.map((id) => {
                const rolls = tiebreak.diceByPlayer[id] ?? [];
                const color = view.players.find((p) => p.id === id)?.color ?? 'black';
                return (
                  <div key={id} className="crypt-tiebreak__row">
                    <strong>{nameOf(id)}</strong>
                    {rolls.length === 0 ? (
                      <span>รอทอย</span>
                    ) : rolls[0] === 0 ? (
                      <span>ไม่มีเต๋าเหลือ</span>
                    ) : (
                      <>
                        {rolls.map((n, i) => (
                          <DieFace key={i} color={color} value={n} />
                        ))}
                        <span>รวม {rolls.reduce((a, b) => a + b, 0)}</span>
                      </>
                    )}
                  </div>
                );
              })}
            </section>
          ) : null}

          <section className="crypt-collectors" aria-label="นักสะสม">
            {view.collectors.map((c) => {
              const canUse = collectorUsable(c.type);
              const owned = pileCount(c.type);
              return (
                <button
                  key={c.type}
                  type="button"
                  className="crypt-collector"
                  data-usable={canUse || undefined}
                  onClick={() => setCollectorOpen(c.type)}
                  aria-label={`${cryptCollectorTitle(c.type, c.side)} คุณมี ${owned} ใบ${canUse ? ' ใช้ได้ตอนนี้' : ''}`}
                >
                  <span className="crypt-card">
                    <img src={cryptCollectorUrl(c.publicId)} alt="" />
                  </span>
                  <span className="crypt-collector__name">
                    {c.type === 'jewelry' ? (
                      <>
                        <span className="crypt-wide-only">เครื่อง</span>ประดับ
                      </>
                    ) : (
                      CRYPT_TYPE_LABEL_TH[c.type]
                    )}
                  </span>
                  <span className="crypt-collector__count" data-none={owned === 0 || undefined}>
                    มี {owned}
                  </span>
                </button>
              );
            })}
          </section>
        </div>
      </GameTable>

      <Sheet
        open={openCollector != null}
        onClose={() => setCollectorOpen(null)}
        title={
          openCollector ? cryptCollectorTitle(openCollector.type, openCollector.side) : 'นักสะสม'
        }
      >
        {openCollector ? (
          <div className="crypt-collector-detail">
            <img
              src={cryptCollectorUrl(openCollector.publicId)}
              alt={cryptCollectorTitle(openCollector.type, openCollector.side)}
            />
            <p>{CRYPT_COLLECTOR_ABILITY_TH[openCollector.type][openCollector.side]}</p>
            {openCollector.type === 'remains' && canRemains ? (
              <Button type="button" size="lg" onClick={openRemains}>
                ใช้ซาก: คืนเต๋า
              </Button>
            ) : null}
            {openCollector.type === 'manuscript' && canManuscript ? (
              <Button type="button" size="lg" onClick={openManuscript}>
                ใช้คัมภีร์: แอบดู
              </Button>
            ) : null}
            {openCollectorPile ? (
              <div className="crypt-pile">
                <h3>ของคุณ {pileCount(openCollector.type)} ใบ</h3>
                <PileCards pile={openCollectorPile} />
              </div>
            ) : (
              <p className="crypt-muted">คุณยังไม่มีสมบัติชนิดนี้</p>
            )}
          </div>
        ) : null}
      </Sheet>

      <GameDialog
        open={view.phase === 'pottery_b' && isMyTurn && !recap}
        onClose={() => undefined}
        dismissible={false}
        size="lg"
        title="ใช้เครื่องปั้นไหม?"
        description={
          <>
            หงายเครื่องปั้น 2 ใบ เพื่อหยิบการ์ดคว่ำ 1 ใบจากสุสาน ·{' '}
            {view.potteryBEndsAtMs ? <Countdown endsAtMs={view.potteryBEndsAtMs} /> : null}
          </>
        }
        actions={
          <>
            <Button
              type="button"
              variant="secondary"
              size="lg"
              onClick={() => send({ type: 'pottery-b-skip' })}
            >
              ข้าม
            </Button>
            <Button
              type="button"
              size="lg"
              disabled={potteryPick.length !== 2 || potteryTarget == null}
              onClick={() => {
                if (potteryPick.length !== 2 || potteryTarget == null) return;
                send({
                  type: 'pottery-b-use',
                  potteryIds: [potteryPick[0]!, potteryPick[1]!],
                  faceDownCryptIndex: potteryTarget,
                });
              }}
            >
              หยิบสมบัติ
            </Button>
          </>
        }
      >
        <div className="crypt-dialog-blocks">
          <h3>เครื่องปั้นของคุณ — เลือก 2 ใบ ({potteryPick.length}/2)</h3>
          <CardPicker
            label="เครื่องปั้น"
            cards={myFaceDown('pottery')}
            picked={potteryPick}
            onPick={(id) => setPotteryPick(togglePair(id))}
          />
          <h3>หยิบใบไหน?</h3>
          <div className="crypt-pick-row" role="group" aria-label="การ์ดคว่ำในสุสาน">
            {view.crypt
              .filter((slot) => !slot.card.faceUp)
              .map((slot) => (
                <button
                  key={slot.index}
                  type="button"
                  className={`crypt-card crypt-card--selectable${potteryTarget === slot.index ? ' crypt-card--selected' : ''}`}
                  aria-pressed={potteryTarget === slot.index}
                  onClick={() => setPotteryTarget(slot.index)}
                >
                  <img
                    src={cryptImageForKey(slot.card.imageKey)}
                    alt={`${CRYPT_TYPE_LABEL_TH[slot.card.type]} คว่ำ`}
                  />
                </button>
              ))}
          </div>
        </div>
      </GameDialog>

      <GameDialog
        open={awaitingIdol && Boolean(me?.canIdolA)}
        onClose={() => undefined}
        dismissible={false}
        title="ใช้รูปปั้นทอยใหม่ไหม?"
        description={
          pendingIdolDie
            ? `ทอยได้ ${pendingIdolDie.rollResult ?? '—'} แต่ต้องได้ ${pendingIdolDie.effort ?? '—'} ขึ้นไป — หงายรูปปั้น 1 ใบเพื่อทอยลูกนี้อีกครั้ง`
            : undefined
        }
        actions={
          <>
            <Button
              type="button"
              variant="secondary"
              size="lg"
              onClick={() => send({ type: 'idol-a-skip' })}
            >
              ไม่ทอยใหม่
            </Button>
            <Button
              type="button"
              size="lg"
              disabled={!pickedIdol}
              onClick={() => {
                if (!pickedIdol || !view.pendingIdolADieId) return;
                send({
                  type: 'idol-a-reroll',
                  idolId: pickedIdol,
                  dieId: view.pendingIdolADieId,
                });
              }}
            >
              ทอยใหม่
            </Button>
          </>
        }
      >
        <CardPicker
          label="รูปปั้น"
          cards={idolCards}
          picked={pickedIdol ? [pickedIdol] : []}
          onPick={setIdolPick}
        />
      </GameDialog>

      <GameDialog
        open={remainsOpen && canRemains}
        onClose={() => setRemainsOpen(false)}
        title="ใช้ซาก 2 ใบ คืนเต๋า"
        description={`คืนเต๋าหมดแรง ${Math.min(view.remainsARecoverCount, me?.exhaustedDice ?? 0)} ลูก · เลือกแล้ว ${remainsPick.length}/2 ใบ`}
        actions={
          <Button
            type="button"
            size="lg"
            disabled={remainsPick.length !== 2}
            onClick={() => {
              if (remainsPick.length !== 2) return;
              send({ type: 'remains-a', remainsIds: [remainsPick[0]!, remainsPick[1]!] });
              setRemainsOpen(false);
            }}
          >
            คืนเต๋า
          </Button>
        }
      >
        <CardPicker
          label="ซาก"
          cards={myFaceDown('remains')}
          picked={remainsPick}
          onPick={(id) => setRemainsPick(togglePair(id))}
        />
      </GameDialog>

      <GameDialog
        open={manuscriptOpen && canManuscript}
        onClose={() => setManuscriptOpen(false)}
        title="ใช้คัมภีร์ 1 ใบ แอบดูสุสาน"
        description="คุณจะเห็นค่าของการ์ดคว่ำทุกใบในรอบนี้"
        actions={
          <Button
            type="button"
            size="lg"
            disabled={!manuscriptPick}
            onClick={() => {
              if (!manuscriptPick) return;
              send({ type: 'manuscript-b', manuscriptId: manuscriptPick });
              setManuscriptOpen(false);
            }}
          >
            แอบดู
          </Button>
        }
      >
        <CardPicker
          label="คัมภีร์"
          cards={myFaceDown('manuscript')}
          picked={manuscriptPick ? [manuscriptPick] : []}
          onPick={setManuscriptPick}
        />
      </GameDialog>

      <GameDialog
        open={pilesPlayer != null}
        onClose={() => setPilesOf(null)}
        title={pilesPlayer?.id === myId ? 'สมบัติของคุณ' : `สมบัติของ ${pilesPlayer?.name ?? ''}`}
        description={
          pilesPlayer?.id === myId
            ? 'คนอื่นเห็นแค่ชนิดกับจำนวนของใบที่ยังคว่ำ'
            : 'ใบที่ยังคว่ำจะเห็นแค่ชนิด'
        }
        actions={
          <Button type="button" variant="secondary" size="lg" onClick={() => setPilesOf(null)}>
            ปิด
          </Button>
        }
      >
        {pilesPlayer && pilesPlayer.piles.length > 0 ? (
          <div className="crypt-dialog-blocks">
            {pilesPlayer.piles.map((pile) => (
              <div key={pile.type} className="crypt-pile">
                <h3>
                  {CRYPT_TYPE_LABEL_TH[pile.type]} {pile.faceDownCount + pile.faceUp.length} ใบ
                </h3>
                <PileCards pile={pile} />
              </div>
            ))}
          </div>
        ) : (
          <p className="crypt-muted">ยังไม่มีสมบัติ</p>
        )}
      </GameDialog>

      {showResults ? (
        <GameOverModal
          titleId={GAME_OVER_TITLE_ID}
          onLeave={onLeave}
          onRestart={onRestart}
          tone={view.result?.winners.includes(myId) ? 'win' : 'lose'}
          gameId="crypt"
        >
          <div>
            <h2 id={GAME_OVER_TITLE_ID}>
              {view.result?.winners.includes(myId)
                ? (view.result?.winners.length ?? 0) > 1
                  ? 'เสมอ — คุณชนะร่วมกัน!'
                  : 'คุณชนะ!'
                : 'เกมจบแล้ว'}
            </h2>
            {view.result?.reason ? <p>{view.result.reason}</p> : null}
            {(view.result?.winners.length ?? 0) > 1 ? (
              <p>
                ผู้ชนะร่วม:{' '}
                {view
                  .result!.winners.map((id) => view.players.find((p) => p.id === id)?.name ?? id)
                  .join(', ')}
              </p>
            ) : null}
            <Standings
              ariaLabel="อันดับสุดท้าย"
              rows={(view.scores ?? [])
                .slice()
                .sort(
                  (a, b) =>
                    b.total - a.total ||
                    Number(view.result?.winners.includes(b.playerId)) -
                      Number(view.result?.winners.includes(a.playerId)),
                )
                .map((s, i, sorted) => {
                  const p = view.players.find((x) => x.id === s.playerId);
                  return {
                    id: s.playerId,
                    rank: view.result?.winners.includes(s.playerId)
                      ? 1
                      : Math.max(
                          sorted.findIndex((x) => x.total === s.total) + 1,
                          Math.min(i + 1, (view.result?.winners.length ?? 1) + 1),
                        ),
                    name: p?.name ?? s.playerId,
                    playerId: s.playerId,
                    isMe: s.playerId === myId,
                    value: `${s.total} แต้ม`,
                    detail: `สมบัติ ${s.treasurePoints} · โบนัส ${s.collectorBonus} · เต๋า ${s.dieBonus}`,
                  };
                })}
            />
          </div>
        </GameOverModal>
      ) : null}
    </>
  );
}
