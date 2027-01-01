import { useEffect, useState, type ReactNode, type RefObject } from 'react';
import type { AbracaAction, AbracaPlayerView, AbracaSpellRank, AbracaSpellReveal } from 'shared';
import { ABRACA_SPELL_BY_ID, ABRACA_SPELLBOOK } from 'shared';
import {
  ActionBar,
  GameTable,
  GameTopBar,
  Notice,
  SeatList,
  TurnBanner,
  type TurnBannerTone,
} from '../../components/game-kit';
import { GameSoundButton } from '../../components/game-motion/GameSoundButton';
import { Button, Dice } from '../../components/ui';
import { imageMap } from '../../imageMap';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import { AbracawhatGameOver, AbracawhatRoundSummary } from './AbracawhatEndings';
import { useAbracawhatMotion } from './useAbracawhatMotion';
import './abracawhat.css';

type Props = {
  gameState: AbracaPlayerView;
  myId: string;
  sendAction: (action: unknown) => void;
  onLeave: () => void;
  onRestart?: () => void;
};

const RANKS: AbracaSpellRank[] = [1, 2, 3, 4, 5, 6, 7, 8];
const spellImage = (rank: number) => imageMap.abracawhat.spell[rank as AbracaSpellRank];

const DIE_LABEL = {
  dragon_success: 'มังกรโบราณ',
  dragon_fail: 'อัญเชิญมังกรล้มเหลว',
  sweet_dream: 'ความฝันหวาน',
  generic: 'ลูกเต๋า',
} as const;

function revealCopy(reveal: AbracaSpellReveal): { title: string; detail: string | null } {
  switch (reveal.outcome) {
    case 'success':
      return { title: 'ทายถูก — ร่ายสำเร็จ', detail: null };
    case 'fail_no_stone':
      return { title: 'ทายผิด — ไม่มีหินนี้ในมือ', detail: null };
    case 'fail_dragon':
      return {
        title: 'ทายผิด — มังกรล้มเหลว',
        detail: `ทอยได้ ${reveal.dragonDamage} · เสียเลือด ${reveal.dragonDamage}`,
      };
    case 'fail_chain':
      return {
        title: 'ทายผิด — เลขต่ำกว่าลำดับ',
        detail: `ต้องร่ายเลข ≥ ${reveal.chainRequiredRank}`,
      };
  }
}

export function AbracawhatGame({ gameState, myId, sendAction, onLeave, onRestart }: Props) {
  const view = gameState;
  const motion = useAbracawhatMotion(view, myId);
  const isGameOver = view.phase === 'game_over';
  const isMyTurn = view.phase === 'playing' && view.currentPlayerId === myId;
  const canCast = isMyTurn && view.subPhase === 'normal';
  const pickingSecret = isMyTurn && view.subPhase === 'pick_secret';
  const canEndTurn = canCast && view.successfulCastsThisTurn >= 1;
  const current = view.players.find((p) => p.id === view.currentPlayerId);
  const me = view.players.find((p) => p.id === myId);

  useYourTurnToast(isMyTurn, view.phase === 'playing');

  const send = (action: AbracaAction) => sendAction(action);

  const [diceRolling, setDiceRolling] = useState(false);
  useEffect(() => {
    if (!view.lastDieRoll) return;
    setDiceRolling(true);
    const t = window.setTimeout(() => setDiceRolling(false), 560);
    return () => clearTimeout(t);
  }, [view.lastDieRoll]);

  /* Dismissed dialogs: reveals restart their count each round. */
  const [dismissedSummaryRound, setDismissedSummaryRound] = useState(0);
  const [dismissedReveal, setDismissedReveal] = useState({ round: view.roundNo, seq: 0 });
  const dismissedRevealSeq = dismissedReveal.round === view.roundNo ? dismissedReveal.seq : 0;

  const reveal = view.lastSpellReveal;
  /* The cast result is a notice, not a dialog: it never holds up play. */
  const showReveal = reveal != null && reveal.seq > dismissedRevealSeq && !isGameOver;
  const dismissReveal = () => {
    if (reveal) setDismissedReveal({ round: view.roundNo, seq: reveal.seq });
  };

  const summary = view.lastRoundSummary;
  const showSummary = summary != null && summary.roundNo > dismissedSummaryRound;

  /* A picked spell belongs to one cast. */
  const castKey = `${view.roundNo}|${view.currentPlayerId}|${view.successfulCastsThisTurn}|${reveal?.seq ?? 0}`;
  const [pickKey, setPickKey] = useState(castKey);
  const [pick, setPick] = useState<AbracaSpellRank | null>(null);
  if (pickKey !== castKey) {
    setPickKey(castKey);
    setPick(null);
  }
  const chainBlocked = (n: number) =>
    view.lastCastRankThisTurn != null && n < view.lastCastRankThisTurn;
  const picked = canCast && pick != null && !chainBlocked(pick) ? pick : null;

  /* ── Turn banner ── */
  let tone: TurnBannerTone = isMyTurn ? 'you' : 'other';
  let turnText: string;
  if (isGameOver) {
    tone = 'waiting';
    turnText = 'เกมจบแล้ว';
  } else if (pickingSecret) {
    turnText = 'เลือกหินลับ';
  } else if (isMyTurn) {
    turnText = 'ตาของคุณ — ร่ายเวท';
  } else {
    turnText = `รอ ${current?.name ?? '…'} เล่น`;
  }

  /* ── Action bar ── */
  let hint: ReactNode = view.lastEvent || null;
  let tray: ReactNode = null;
  let buttons: ReactNode = null;

  if (pickingSecret) {
    hint = 'เลือกหินลับ 1 กอง';
    buttons = (
      <div className="aw-secret-picks">
        {Array.from({ length: view.pickSecretCount }, (_, i) => (
          <Button
            key={i}
            type="button"
            size="lg"
            variant="secondary"
            onClick={() => send({ type: 'pick_secret', index: i })}
          >
            กอง {i + 1}
          </Button>
        ))}
      </div>
    );
  } else if (canCast) {
    const spell = picked != null ? ABRACA_SPELL_BY_ID[picked] : null;
    hint = spell
      ? `${picked}. ${spell.nameTh} — ${spell.effectTh}`
      : view.lastCastRankThisTurn != null
        ? `ร่ายต่อ: ต้องเป็นเลข ≥ ${view.lastCastRankThisTurn}`
        : 'ร่ายเวทเลข 1–8 ใดก็ได้';
    tray = (
      <div className="aw-spells" role="group" aria-label="เลือกเวท">
        {RANKS.map((n) => {
          const sp = ABRACA_SPELL_BY_ID[n];
          return (
            <button
              key={n}
              type="button"
              className="aw-spell"
              disabled={chainBlocked(n)}
              aria-pressed={picked === n}
              title={`${sp.nameTh} — ${sp.effectTh}`}
              aria-label={`${n}. ${sp.nameTh} — ${sp.effectTh}`}
              onClick={() => setPick(n)}
            >
              <img src={spellImage(n)} alt="" />
              <span>{n}</span>
            </button>
          );
        })}
      </div>
    );
    buttons = (
      <>
        <Button
          type="button"
          variant="secondary"
          size="lg"
          disabled={!canEndTurn}
          onClick={() => send({ type: 'end_turn' })}
        >
          จบเทิร์น
        </Button>
        <Button
          type="button"
          size="lg"
          disabled={picked == null}
          onClick={() => picked != null && send({ type: 'cast_spell', spellRank: picked })}
        >
          {picked != null ? `ร่ายเวท ${picked}` : 'เลือกเวทก่อน'}
        </Button>
      </>
    );
  }

  const others = view.players.filter((p) => p.id !== myId);

  return (
    <>
      <GameTable
        className="aw-page"
        topBar={
          <GameTopBar
            title="Abracada…What?"
            meta={`รอบที่ ${view.roundNo} · เป้าหมายขึ้นหอชั้นที่ ${view.targetTowerFloor}`}
            turn={<TurnBanner tone={tone}>{turnText}</TurnBanner>}
            actions={
              <span className="aw-sound">
                <GameSoundButton sound={motion.sound} mute={motion.mute} />
              </span>
            }
            onLeave={onLeave}
            onRestart={onRestart}
          />
        }
        seats={
          <SeatList
            myId={myId}
            ariaLabel="สถานะผู้เล่น Abracawhat"
            seats={view.players.map((p) => ({
              id: p.id,
              name: p.name,
              active: p.id === view.currentPlayerId && !isGameOver,
              status: `มือ ${p.handSize}`,
              trailing: (
                <span
                  className="aw-seat"
                  data-seat={p.id}
                  aria-label={`เลือด ${p.life} ชั้น ${p.towerFloor}`}
                >
                  <b>♥ {p.life}</b>
                  <span>ชั้น {p.towerFloor}</span>
                </span>
              ),
            }))}
          />
        }
        notice={
          showReveal && reveal ? (
            <Notice
              tone={reveal.outcome === 'success' ? 'success' : 'error'}
              onDismiss={dismissReveal}
              className="aw-reveal"
            >
              <img src={spellImage(reveal.spellRank)} alt="" />
              <div>
                <p className="aw-reveal__title">
                  {reveal.outcome === 'success' ? '✓' : '✗'} {revealCopy(reveal).title}
                </p>
                <p className="aw-reveal__who">
                  <b>{view.players.find((p) => p.id === reveal.playerId)?.name ?? '…'}</b> ·{' '}
                  {reveal.spellRank}. {ABRACA_SPELL_BY_ID[reveal.spellRank].nameTh}
                  {revealCopy(reveal).detail ? ` · ${revealCopy(reveal).detail}` : ''}
                </p>
              </div>
            </Notice>
          ) : undefined
        }
        actions={
          <ActionBar className="aw-actions" hint={hint} tray={tray} steady>
            {buttons}
          </ActionBar>
        }
      >
        <div ref={motion.ref as RefObject<HTMLDivElement>} className="aw-stage">
          <section className="aw-board" data-aw-board aria-label="โต๊ะกลางรอบนี้">
            <div className="aw-board__piles">
              <span>
                กองจั่ว <b>{view.drawPileCount}</b>
              </span>
              <span>
                กองหินลับ <b>{view.secretPileCount}</b>
              </span>
              {view.lastDieRoll ? (
                <span className="aw-die">
                  <Dice
                    value={view.lastDieRoll.value}
                    rolling={diceRolling}
                    size="sm"
                    aria-label={`ลูกเต๋า ${view.lastDieRoll.value}`}
                  />
                  {DIE_LABEL[view.lastDieRoll.context]}
                </span>
              ) : null}
            </div>
            <p className="aw-board__label">หินที่วางแล้ว (รอบนี้)</p>
            <div className="aw-stones">
              {ABRACA_SPELLBOOK.map((s) => {
                const count = view.stonesOnBoardThisRound[s.id] ?? 0;
                return (
                  <div
                    key={s.id}
                    className="aw-stone"
                    data-empty={count === 0}
                    title={`${s.id}. ${s.nameTh}`}
                    aria-label={`หิน ${s.id} วางแล้ว ${count} จาก ${s.id}`}
                  >
                    <img src={spellImage(s.id)} alt="" />
                    <span>
                      {count}/{s.id}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="aw-hands" data-aw-hand-zone aria-label="มือบนโต๊ะ">
            {me ? (
              <div className="aw-hand-row" data-me data-current={me.id === view.currentPlayerId}>
                <div className="aw-hand-row__who">
                  <b>{me.name}</b>
                  <small>มือของคุณ (มองไม่เห็นหน้า)</small>
                </div>
                <div className="aw-hand" aria-label={`มือของคุณ ${me.handSize} ใบ คว่ำหน้า`}>
                  {Array.from({ length: me.handSize }, (_, i) => (
                    <span key={i} className="aw-tile aw-tile--down" />
                  ))}
                  {view.mySecretRanks.map((rank, i) => (
                    <span key={`s-${i}`} className="aw-tile aw-tile--secret" title="หินลับ">
                      <img src={spellImage(rank)} alt="" />
                      <span>{rank}</span>
                      <small>ลับ</small>
                    </span>
                  ))}
                </div>
              </div>
            ) : null}

            {others.map((p) => {
              const hand = view.othersHands[p.id] ?? [];
              return (
                <div
                  key={p.id}
                  className="aw-hand-row"
                  data-current={p.id === view.currentPlayerId}
                >
                  <div className="aw-hand-row__who">
                    <b>{p.name}</b>
                    <small>
                      ♥ {p.life} · ชั้น {p.towerFloor}
                    </small>
                  </div>
                  <div className="aw-hand" aria-label={`มือของ ${p.name}`}>
                    {hand.length === 0 ? <span className="aw-hand__empty">ไม่มีหิน</span> : null}
                    {hand.map((rank, i) => (
                      <span key={`${i}-${rank}`} className="aw-tile">
                        <img src={spellImage(rank)} alt="" />
                        <span>{rank}</span>
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </section>
        </div>
      </GameTable>

      {showSummary && summary ? (
        <AbracawhatRoundSummary
          summary={summary}
          myId={myId}
          isGameOver={isGameOver}
          onClose={() => setDismissedSummaryRound(summary.roundNo)}
        />
      ) : null}

      {isGameOver && view.gameResult && !showSummary ? (
        <AbracawhatGameOver view={view} myId={myId} onLeave={onLeave} onRestart={onRestart} />
      ) : null}
    </>
  );
}
