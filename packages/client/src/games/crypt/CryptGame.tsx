import { useEffect, useState } from 'react';
import type {
  CryptAction,
  CryptPlayerColor,
  CryptPlayerView,
  CryptRoundStep,
  CryptTreasureType,
} from 'shared';
import { CRYPT_COLOR_LABEL_TH, CRYPT_ROUND_STEPS, CRYPT_TITLE, CRYPT_TYPE_LABEL_TH } from 'shared';
import {
  ActionBar,
  GameDialog,
  GameTable,
  GameTopBar,
  Notice,
  SeatList,
  Standings,
  TurnBanner,
  TurnSteps,
  type TurnBannerTone,
} from '../../components/game-kit';
import { GameOverModal } from '../../components/game-shell';
import { Button } from '../../components/ui';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import {
  CRYPT_CARD_RATIO,
  cryptBackUrl,
  cryptCollectorUrl,
  cryptFirstPlayerUrl,
  cryptImageForKey,
  cryptLastPlayerUrl,
  cryptTokenUrl,
  cryptTreasureUrl,
} from './art';
import './crypt.css';

const GAME_OVER_TITLE_ID = 'crypt-game-over-title';

type Props = {
  gameState: CryptPlayerView;
  myId: string;
  sendAction: (action: unknown) => void;
  onLeave: () => void;
  onRestart?: () => void;
};

type Placement = { dieId: string; cryptIndex: number; effort: number };

function DieFace({
  color,
  value,
  exhausted,
}: {
  color: CryptPlayerColor;
  value: number;
  exhausted?: boolean;
}) {
  return (
    <span className={`crypt-die crypt-die--${color}${exhausted ? ' crypt-die--exhausted' : ''}`}>
      <img src={cryptTokenUrl(color)} alt="" />
      {value}
    </span>
  );
}

export function CryptGame({ gameState: view, myId, sendAction, onLeave, onRestart }: Props) {
  const gameOver = view.phase === 'game_over';
  const me = view.players.find((p) => p.id === myId);
  const active = view.players.find((p) => p.id === view.currentPlayerId);
  const isMyTurn = Boolean(view.currentPlayerId === myId && !gameOver);
  const awaitingIdol =
    Boolean(view.pendingIdolADieId) &&
    view.dice.find((d) => d.id === view.pendingIdolADieId)?.ownerId === myId;
  useYourTurnToast(
    isMyTurn || awaitingIdol || Boolean(me?.canRemainsA || me?.canManuscriptB),
    !gameOver,
  );

  const send = (action: CryptAction) => sendAction(action);

  const [selectedCrypt, setSelectedCrypt] = useState<number | null>(null);
  const [effort, setEffort] = useState(3);
  const [dieCount, setDieCount] = useState(1);
  const [placements, setPlacements] = useState<Placement[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [idolPick, setIdolPick] = useState<string | null>(null);
  const [remainsOpen, setRemainsOpen] = useState(false);
  const [remainsPick, setRemainsPick] = useState<string[]>([]);
  const [manuscriptOpen, setManuscriptOpen] = useState(false);
  const [manuscriptPick, setManuscriptPick] = useState<string | null>(null);
  const [potteryPick, setPotteryPick] = useState<string[]>([]);
  const [potteryTarget, setPotteryTarget] = useState<number | null>(null);
  const [showMine, setShowMine] = useState(false);

  const syncKey = `${view.phase}|${view.currentPlayerId}|${view.roundIndex}|${view.rollQueueIndex}|${view.pendingIdolADieId}|${view.dispatchIsLastPlayerTurn}|${view.lastEvent}`;
  const [localKey, setLocalKey] = useState(syncKey);
  if (localKey !== syncKey) {
    setLocalKey(syncKey);
    setSelectedCrypt(null);
    setPlacements(view.pendingPlacements ?? []);
    setIdolPick(null);
    setPotteryPick([]);
    setPotteryTarget(null);
    setNotice(null);
    if (!me?.canRemainsA) setRemainsOpen(false);
    if (!me?.canManuscriptB) setManuscriptOpen(false);
  }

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

  let tone: TurnBannerTone = 'other';
  let turnText: string;
  if (gameOver) {
    tone = 'waiting';
    turnText = 'เกมจบแล้ว';
  } else if (view.phase === 'tiebreak') {
    tone = isMyTurn ? 'you' : 'other';
    turnText = isMyTurn ? 'ตาของคุณ — ทอยตัดสินเสมอ' : `รอ ${active?.name ?? '…'} ทอยตัดสิน`;
  } else if (view.phase === 'pottery_b') {
    tone = isMyTurn ? 'you' : 'waiting';
    turnText = isMyTurn
      ? 'ตาของคุณ — ใช้ Pottery B หรือข้าม'
      : `Pottery B — รอ ${active?.name ?? '…'}`;
  } else if (view.phase === 'dispatch') {
    tone = isMyTurn ? 'you' : 'other';
    turnText = isMyTurn
      ? view.dispatchIsLastPlayerTurn
        ? 'ตาของคุณ — Last Player วางได้ใบเดียว'
        : 'ตาของคุณ — วางคนรับใช้'
      : `ตาของ ${active?.name ?? '…'} — วางคนรับใช้`;
  } else if (view.phase === 'roll') {
    if (awaitingIdol) {
      tone = 'you';
      turnText = 'เต๋าหมดแรง — ใช้ Idol A รีโรลไหม?';
    } else {
      tone = isMyTurn ? 'you' : 'other';
      turnText = isMyTurn ? 'ตาของคุณ — ทอยเต๋า' : `ตาของ ${active?.name ?? '…'} — ทอยเต๋า`;
    }
  } else {
    turnText = view.lastEvent;
  }

  const availableDice = view.myDice.filter((d) => d.location === 'available');
  const myFaceDown = (type: CryptTreasureType) =>
    me?.piles.find((p) => p.type === type)?.faceDownMine ?? [];

  const addPlacement = () => {
    if (selectedCrypt == null) {
      setNotice('แตะสมบัติก่อน แล้วตั้งหน้าเต๋า');
      return;
    }
    const free = availableDice.filter((d) => !placements.some((p) => p.dieId === d.id));
    if (free.length === 0) {
      setNotice('ไม่มีลูกเต๋าเหลือ');
      return;
    }
    const take = Math.min(dieCount, free.length);
    const next = [...placements];
    for (let i = 0; i < take; i += 1) {
      next.push({ dieId: free[i]!.id, cryptIndex: selectedCrypt, effort });
    }
    if (view.dispatchIsLastPlayerTurn) {
      const slots = new Set(next.map((p) => p.cryptIndex));
      if (slots.size > 1) {
        setNotice('Last Player วางได้ใบเดียว');
        return;
      }
    }
    setPlacements(next);
    setNotice(null);
    send({ type: 'dispatch-set', placements: next });
  };

  const clearPlacements = () => {
    setPlacements([]);
    send({ type: 'dispatch-set', placements: [] });
  };

  const rollingDie = view.rollingDieId ? view.dice.find((d) => d.id === view.rollingDieId) : null;

  return (
    <>
      <GameTable
        className="crypt-page"
        topBar={
          <GameTopBar
            title={CRYPT_TITLE}
            meta={`รอบ ${view.roundIndex + 1}/${view.totalRounds} · สำรับ ${view.deckCount}`}
            turn={<TurnBanner tone={tone}>{turnText}</TurnBanner>}
            steps={
              <TurnSteps
                label="ลำดับในหนึ่งรอบ"
                current={gameOver || view.phase === 'tiebreak' ? null : view.roundStep}
                steps={CRYPT_ROUND_STEPS.map((s) => ({
                  id: s.id as CryptRoundStep,
                  label: s.label,
                }))}
              />
            }
            onLeave={onLeave}
            onRestart={onRestart}
          />
        }
        seats={
          <SeatList
            myId={myId}
            seats={view.players.map((p) => ({
              id: p.id,
              name: p.name,
              active: !gameOver && p.id === view.currentPlayerId,
              status: `พร้อม ${p.availableDice} · หมดแรง ${p.exhaustedDice}`,
              trailing: (
                <div className="crypt-seat-extras">
                  {p.isFirstPlayer ? <span className="crypt-badge">First</span> : null}
                  {p.isLastPlayer && view.players.length > 2 ? (
                    <span className="crypt-badge">Last</span>
                  ) : null}
                  <img
                    src={cryptTokenUrl(p.color)}
                    alt={CRYPT_COLOR_LABEL_TH[p.color]}
                    width={18}
                    height={18}
                  />
                  <div className="crypt-pile-dots" title="สมบัติที่เก็บ">
                    {p.piles.map((pile) => (
                      <span
                        key={pile.type}
                        className="crypt-pile-dot"
                        title={`${CRYPT_TYPE_LABEL_TH[pile.type]} ×${pile.faceDownCount + pile.faceUp.length}`}
                      >
                        <img src={cryptBackUrl(pile.type)} alt={CRYPT_TYPE_LABEL_TH[pile.type]} />
                      </span>
                    ))}
                    <span style={{ fontSize: '0.72rem' }}>{p.treasureCount}</span>
                  </div>
                </div>
              ),
            }))}
          />
        }
        notice={notice ? <Notice tone="error">{notice}</Notice> : undefined}
        side={
          <div className="crypt-side-panel">
            <div>
              <h3 className="crypt-row-title">กองสมบัติของฉัน</h3>
              <Button type="button" size="sm" variant="secondary" onClick={() => setShowMine(true)}>
                เปิดดูกอง
              </Button>
            </div>
            {(me?.canRemainsA || me?.canManuscriptB) && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {me?.canRemainsA ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setRemainsPick([]);
                      setRemainsOpen(true);
                    }}
                  >
                    Remains A — คืนเต๋า {view.remainsARecoverCount} ลูก
                  </Button>
                ) : null}
                {me?.canManuscriptB ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setManuscriptPick(null);
                      setManuscriptOpen(true);
                    }}
                  >
                    Manuscript B — แอบดู Crypt
                  </Button>
                ) : null}
              </div>
            )}
            <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              {view.lastEvent}
            </p>
            {(view.firstPlayerId === myId || view.lastPlayerId === myId) && (
              <img
                className="crypt-card crypt-card--turn"
                src={view.firstPlayerId === myId ? cryptFirstPlayerUrl : cryptLastPlayerUrl}
                alt={view.firstPlayerId === myId ? 'First Player' : 'Last Player'}
              />
            )}
          </div>
        }
        actions={
          <ActionBar
            steady
            hint={
              view.phase === 'dispatch' && isMyTurn
                ? selectedCrypt == null
                  ? 'แตะสมบัติบนโต๊ะก่อน'
                  : `ใบที่ ${selectedCrypt + 1} · หน้า ${effort} · ${dieCount} ลูก`
                : view.phase === 'roll' && isMyTurn && !awaitingIdol
                  ? rollingDie
                    ? `ทอย effort ${rollingDie.effort ?? '—'}`
                    : 'รอคิวทอย'
                  : view.phase === 'pottery_b'
                    ? 'เลือกในหน้าต่าง Pottery B'
                    : undefined
            }
            tray={
              view.phase === 'dispatch' && isMyTurn ? (
                <div className="crypt-dispatch-tray">
                  <div className="crypt-stepper" aria-label="หน้าเต๋า">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => setEffort((e) => Math.max(1, e - 1))}
                    >
                      −
                    </Button>
                    <span className="crypt-stepper-value" title="หน้าเต๋า">
                      {effort}
                    </span>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => setEffort((e) => Math.min(6, e + 1))}
                    >
                      +
                    </Button>
                  </div>
                  <div className="crypt-stepper" aria-label="จำนวนลูก">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => setDieCount((n) => Math.max(1, n - 1))}
                    >
                      −
                    </Button>
                    <span className="crypt-stepper-value" title="จำนวนลูก">
                      ×{dieCount}
                    </span>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => setDieCount((n) => Math.min(3, n + 1))}
                    >
                      +
                    </Button>
                  </div>
                  {placements.map((p) =>
                    me ? <DieFace key={p.dieId} color={me.color} value={p.effort} /> : null,
                  )}
                </div>
              ) : undefined
            }
          >
            {view.phase === 'dispatch' && isMyTurn ? (
              <>
                <Button type="button" variant="secondary" size="md" onClick={addPlacement}>
                  เพิ่ม
                </Button>
                <Button type="button" variant="secondary" size="md" onClick={clearPlacements}>
                  ล้าง
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  onClick={() => send({ type: 'dispatch-pass' })}
                >
                  ไม่วาง
                </Button>
                <Button
                  type="button"
                  size="md"
                  disabled={placements.length === 0}
                  onClick={() => send({ type: 'dispatch-confirm' })}
                >
                  ยืนยัน
                </Button>
              </>
            ) : null}

            {view.phase === 'roll' && isMyTurn && !view.pendingIdolADieId ? (
              <Button type="button" size="lg" onClick={() => send({ type: 'roll-die' })}>
                ทอยเต๋า
              </Button>
            ) : null}

            {view.phase === 'tiebreak' && isMyTurn ? (
              <Button type="button" size="lg" onClick={() => send({ type: 'tiebreak-roll' })}>
                ทอยตัดสิน
              </Button>
            ) : null}
          </ActionBar>
        }
      >
        <div className="crypt-table">
          <section>
            <h3 className="crypt-row-title">Crypt</h3>
            <div className="crypt-crypt-row">
              {view.crypt.map((slot) => {
                const selectable =
                  (view.phase === 'dispatch' && isMyTurn) ||
                  (view.phase === 'pottery_b' && isMyTurn && !slot.card.faceUp);
                const selected =
                  selectedCrypt === slot.index ||
                  (view.phase === 'pottery_b' && potteryTarget === slot.index);
                return (
                  <button
                    key={slot.card.id}
                    type="button"
                    className={`crypt-card${selectable ? ' crypt-card--selectable' : ''}${selected ? ' crypt-card--selected' : ''}`}
                    disabled={!selectable}
                    onClick={() => {
                      if (view.phase === 'dispatch' && isMyTurn) setSelectedCrypt(slot.index);
                      if (view.phase === 'pottery_b' && isMyTurn && !slot.card.faceUp) {
                        setPotteryTarget(slot.index);
                      }
                    }}
                    aria-label={`${CRYPT_TYPE_LABEL_TH[slot.card.type]}${slot.card.faceUp && slot.card.value != null ? ` ค่า ${slot.card.value}` : ' คว่ำ'}`}
                  >
                    <img
                      src={cryptImageForKey(slot.card.imageKey)}
                      alt=""
                      style={{ aspectRatio: CRYPT_CARD_RATIO }}
                    />
                    {slot.effortByOwner.length > 0 ? (
                      <span className="crypt-effort-chip">
                        {slot.effortByOwner.map((e) => e.total).join('/')}
                      </span>
                    ) : null}
                    <div className="crypt-slot-meta">
                      {slot.dice.map((d) => (
                        <DieFace
                          key={d.dieId}
                          color={d.color}
                          value={d.rollResult ?? d.effort}
                          exhausted={d.exhausted}
                        />
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          <section>
            <h3 className="crypt-row-title">Collectors</h3>
            <div className="crypt-collector-row">
              {view.collectors.map((c) => (
                <div
                  key={c.type}
                  className="crypt-card"
                  title={`${CRYPT_TYPE_LABEL_TH[c.type]} ${c.side}`}
                >
                  <img src={cryptCollectorUrl(c.publicId)} alt={`${c.type} ${c.side}`} />
                </div>
              ))}
            </div>
          </section>

          {view.manuscriptPeek && view.manuscriptPeek.length > 0 ? (
            <section>
              <h3 className="crypt-row-title">Manuscript B — การ์ดคว่ำที่คุณเห็น</h3>
              <div className="crypt-crypt-row">
                {view.manuscriptPeek.map((c) => (
                  <div key={`${c.cryptIndex}-${c.publicId}`} className="crypt-card">
                    <img src={cryptTreasureUrl(c.publicId)} alt={`${c.type} ${c.value}`} />
                  </div>
                ))}
              </div>
            </section>
          ) : null}
        </div>
      </GameTable>

      <GameDialog
        open={view.phase === 'pottery_b' && isMyTurn}
        onClose={() => undefined}
        dismissible={false}
        size="lg"
        title="Pottery B"
        description="เลือก Pottery คว่ำ 2 ใบ แล้วเลือกการ์ดคว่ำใน Crypt — หรือข้าม"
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
              ใช้ Pottery B
            </Button>
          </>
        }
      >
        <div className="crypt-dialog-blocks">
          <p className="crypt-row-title">Pottery ของคุณ (เลือก 2)</p>
          <div className="crypt-crypt-row">
            {myFaceDown('pottery').map((c) => {
              const on = potteryPick.includes(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`crypt-card crypt-card--selectable${on ? ' crypt-card--selected' : ''}`}
                  onClick={() => {
                    setPotteryPick((prev) => {
                      if (prev.includes(c.id)) return prev.filter((x) => x !== c.id);
                      if (prev.length >= 2) return [prev[1]!, c.id];
                      return [...prev, c.id];
                    });
                  }}
                >
                  <img src={cryptTreasureUrl(c.publicId)} alt={`pottery ${c.value}`} />
                </button>
              );
            })}
          </div>
          <p className="crypt-row-title">การ์ดคว่ำใน Crypt</p>
          <div className="crypt-crypt-row">
            {view.crypt.map((slot) =>
              slot.card.faceUp ? null : (
                <button
                  key={slot.card.id}
                  type="button"
                  className={`crypt-card crypt-card--selectable${potteryTarget === slot.index ? ' crypt-card--selected' : ''}`}
                  onClick={() => setPotteryTarget(slot.index)}
                >
                  <img
                    src={cryptImageForKey(slot.card.imageKey)}
                    alt={CRYPT_TYPE_LABEL_TH[slot.card.type]}
                  />
                </button>
              ),
            )}
          </div>
        </div>
      </GameDialog>

      <GameDialog
        open={awaitingIdol && Boolean(me?.canIdolA)}
        onClose={() => undefined}
        dismissible={false}
        title="Idol A — เลือก Idol เพื่อรีโรล"
        actions={
          <>
            <Button
              type="button"
              variant="secondary"
              size="lg"
              onClick={() => send({ type: 'idol-a-skip' })}
            >
              ไม่รีโรล
            </Button>
            <Button
              type="button"
              size="lg"
              disabled={!idolPick}
              onClick={() => {
                if (!idolPick || !view.pendingIdolADieId) return;
                send({
                  type: 'idol-a-reroll',
                  idolId: idolPick,
                  dieId: view.pendingIdolADieId,
                });
              }}
            >
              ใช้ Idol A
            </Button>
          </>
        }
      >
        <div className="crypt-crypt-row">
          {myFaceDown('idol').map((c) => (
            <button
              key={c.id}
              type="button"
              className={`crypt-card crypt-card--selectable${idolPick === c.id ? ' crypt-card--selected' : ''}`}
              onClick={() => setIdolPick(c.id)}
            >
              <img src={cryptTreasureUrl(c.publicId)} alt={`idol ${c.value}`} />
            </button>
          ))}
        </div>
      </GameDialog>

      <GameDialog
        open={remainsOpen && Boolean(me?.canRemainsA)}
        onClose={() => {
          setRemainsOpen(false);
          setRemainsPick([]);
        }}
        title="Remains A — เลือกซาก 2 ใบ"
        description={`คืนเต๋าหมดแรงได้สูงสุด ${view.remainsARecoverCount} ลูก`}
        actions={
          <Button
            type="button"
            size="lg"
            disabled={remainsPick.length !== 2}
            onClick={() => {
              if (remainsPick.length !== 2) return;
              send({ type: 'remains-a', remainsIds: [remainsPick[0]!, remainsPick[1]!] });
              setRemainsOpen(false);
              setRemainsPick([]);
            }}
          >
            ยืนยัน
          </Button>
        }
      >
        <div className="crypt-crypt-row">
          {myFaceDown('remains').map((c) => {
            const on = remainsPick.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                className={`crypt-card crypt-card--selectable${on ? ' crypt-card--selected' : ''}`}
                onClick={() => {
                  setRemainsPick((prev) => {
                    if (prev.includes(c.id)) return prev.filter((x) => x !== c.id);
                    if (prev.length >= 2) return [prev[1]!, c.id];
                    return [...prev, c.id];
                  });
                }}
              >
                <img src={cryptTreasureUrl(c.publicId)} alt={`remains ${c.value}`} />
              </button>
            );
          })}
        </div>
      </GameDialog>

      <GameDialog
        open={manuscriptOpen && Boolean(me?.canManuscriptB)}
        onClose={() => {
          setManuscriptOpen(false);
          setManuscriptPick(null);
        }}
        title="Manuscript B — เลือกคัมภีร์ 1 ใบ"
        actions={
          <Button
            type="button"
            size="lg"
            disabled={!manuscriptPick}
            onClick={() => {
              if (!manuscriptPick) return;
              send({ type: 'manuscript-b', manuscriptId: manuscriptPick });
              setManuscriptOpen(false);
              setManuscriptPick(null);
            }}
          >
            แอบดู
          </Button>
        }
      >
        <div className="crypt-crypt-row">
          {myFaceDown('manuscript').map((c) => (
            <button
              key={c.id}
              type="button"
              className={`crypt-card crypt-card--selectable${manuscriptPick === c.id ? ' crypt-card--selected' : ''}`}
              onClick={() => setManuscriptPick(c.id)}
            >
              <img src={cryptTreasureUrl(c.publicId)} alt={`manuscript ${c.value}`} />
            </button>
          ))}
        </div>
      </GameDialog>

      <GameDialog
        open={showMine}
        onClose={() => setShowMine(false)}
        title="กองสมบัติของฉัน"
        description="ใบคว่ำคนอื่นเห็นแค่ชนิดกับจำนวน — คุณเห็นค่าได้"
      >
        <div className="crypt-side-piles">
          {(me?.piles ?? []).map((pile) => (
            <div key={pile.type} className="crypt-side-pile">
              <strong>{CRYPT_TYPE_LABEL_TH[pile.type]}</strong>
              <span>
                คว่ำ {pile.faceDownCount} · หงาย {pile.faceUp.length}
              </span>
              {(pile.faceDownMine ?? []).map((c) => (
                <img
                  key={c.id}
                  src={cryptTreasureUrl(c.publicId)}
                  alt={`${pile.type} ${c.value}`}
                />
              ))}
              {pile.faceUp.map((c) => (
                <img
                  key={c.id}
                  src={cryptTreasureUrl(c.publicId)}
                  alt={`${pile.type} ${c.value}`}
                />
              ))}
            </div>
          ))}
        </div>
      </GameDialog>

      {gameOver ? (
        <GameOverModal
          titleId={GAME_OVER_TITLE_ID}
          onLeave={onLeave}
          onRestart={onRestart}
          tone={view.result?.winners.includes(myId) ? 'win' : 'lose'}
          gameId="crypt"
        >
          <div>
            <h2 id={GAME_OVER_TITLE_ID}>
              {view.result?.winners.includes(myId) ? 'คุณชนะ!' : 'เกมจบแล้ว'}
            </h2>
            {view.result?.reason ? <p>{view.result.reason}</p> : null}
            <Standings
              ariaLabel="อันดับสุดท้าย"
              rows={(view.scores ?? [])
                .slice()
                .sort((a, b) => b.total - a.total)
                .map((s, i) => {
                  const p = view.players.find((x) => x.id === s.playerId);
                  return {
                    id: s.playerId,
                    rank: i + 1,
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
