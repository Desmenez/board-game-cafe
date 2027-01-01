import { useEffect, useMemo, useState, type ReactNode } from 'react';
import type {
  WavelengthAction,
  WavelengthPlayerView,
  WavelengthSpectrum,
  WavelengthTeam,
} from 'shared';
import {
  ActionBar,
  GameTable,
  GameTopBar,
  Notice,
  Standings,
  TurnBanner,
  type StandingsRow,
  type TurnBannerTone,
  TurnSteps,
} from '../../components/game-kit';
import { GameOverModal } from '../../components/game-shell';
import { PlayerAvatar } from '../../components/player-avatar';
import { Button, Icon, Input } from '../../components/ui';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import { DEFAULT_WAVELENGTH_LAYOUT } from './boardLayout';
import { WavelengthDevice } from './components/WavelengthDevice';
import { WlSeats } from './components/WlSeats';
import { useWlReveal, wlTeamScoreKey } from './useWlReveal';
import {
  WL_NEEDLE_RED,
  WL_TEAM_LABEL,
  buildWlSeats,
  wlOtherTeam,
  wlSeatNeedleColor,
} from './wavelengthView';
import './wavelength.css';

const GAME_OVER_TITLE_ID = 'wl-game-over';
const SUDDEN_DEATH_NOTICE_MS = 7000;

type Props = {
  gameState: WavelengthPlayerView;
  myId: string;
  sendAction: (action: unknown) => void;
  onLeave: () => void;
  onRestart?: () => void;
};

function SpectrumChoices({
  sides,
  onChoose,
}: {
  sides: { a: WavelengthSpectrum; b: WavelengthSpectrum } | null;
  onChoose: (side: 'a' | 'b') => void;
}) {
  return (
    <div className="wl-pick wl-art" role="group" aria-label="สเปกตรัมที่จั่วได้">
      <p className="wl-pick__title">จั่วได้สองคู่ — แตะคู่ที่จะใบ้ในรอบนี้</p>
      <div className="wl-pick__cards" aria-busy={sides == null}>
        {sides == null ? (
          <>
            <div className="wl-pick__skeleton" />
            <div className="wl-pick__skeleton" />
          </>
        ) : (
          (['a', 'b'] as const).map((side) => (
            <button
              key={side}
              type="button"
              className="wl-pick__card"
              onClick={() => onChoose(side)}
              aria-label={`เลือก ${sides[side].left} ถึง ${sides[side].right}`}
            >
              <span className="wl-pick__pole">{sides[side].left}</span>
              <span className="wl-pick__bar" aria-hidden />
              <span className="wl-pick__pole">{sides[side].right}</span>
            </button>
          ))
        )}
      </div>
    </div>
  );
}

export function WavelengthGame({ gameState: view, myId, sendAction, onLeave, onRestart }: Props) {
  const send = (action: WavelengthAction) => sendAction(action);
  const pairs = view.mode === 'pairs';
  const gameOver = view.phase === 'game_over';
  const revealing = view.phase === 'reveal';
  const breakdown = view.revealBreakdown;

  // Everyone may end a reveal, so it is not "your turn" in the sense the toast means.
  useYourTurnToast(view.canAct && !revealing, !gameOver);

  // ── Clue draft ──
  const clueRound = `${view.psychicId}:${view.phase}`;
  const [clueDraft, setClueDraft] = useState('');
  const [draftRound, setDraftRound] = useState(clueRound);
  if (clueRound !== draftRound) {
    setDraftRound(clueRound);
    setClueDraft('');
  }
  const submitClue = () => {
    if (clueDraft.trim()) send({ type: 'submit-clue', text: clueDraft });
  };

  // ── Reveal: scores count only once their points have landed ──
  const reveal = useWlReveal(view);
  const scoresShown = reveal.stage === 'scoring' || reveal.stage === 'done';
  const teamScores = useMemo<Record<WavelengthTeam, number>>(
    () => ({
      orange: view.scores.orange - (reveal.pending[wlTeamScoreKey('orange')] ?? 0),
      purple: view.scores.purple - (reveal.pending[wlTeamScoreKey('purple')] ?? 0),
    }),
    [view.scores, reveal.pending],
  );
  const seats = useMemo(() => {
    const players: Record<string, number> = {};
    const landed: Record<string, number> = {};
    for (const player of view.players) {
      players[player.id] = (view.playerScores[player.id] ?? 0) - (reveal.pending[player.id] ?? 0);
    }
    if (pairs && revealing && scoresShown) {
      for (const row of breakdown?.pairScores ?? []) {
        if (!(row.playerId in reveal.pending)) landed[row.playerId] = row.points;
      }
    }
    return buildWlSeats(view, { teams: teamScores, players, landed });
  }, [view, pairs, revealing, scoresShown, breakdown, reveal.pending, teamScores]);

  // ── Sudden death is announced once, when it starts ──
  const [seenSuddenDeath, setSeenSuddenDeath] = useState(view.suddenDeath);
  const [suddenDeathNotice, setSuddenDeathNotice] = useState(false);
  if (view.suddenDeath !== seenSuddenDeath) {
    setSeenSuddenDeath(view.suddenDeath);
    setSuddenDeathNotice(view.suddenDeath);
  }
  useEffect(() => {
    if (!suddenDeathNotice) return;
    const timer = window.setTimeout(() => setSuddenDeathNotice(false), SUDDEN_DEATH_NOTICE_MS);
    return () => window.clearTimeout(timer);
  }, [suddenDeathNotice]);

  // ── Who, in words ──
  const psychicName = view.playerNames[view.psychicId] ?? 'คนใบ้';
  const activeLabel = WL_TEAM_LABEL[view.activeTeam];
  const opposingTeam = wlOtherTeam(view.activeTeam);
  const opposingLabel = WL_TEAM_LABEL[opposingTeam];
  const canTurnDial = view.canAct && view.phase === 'team_dial' && !view.amPsychic;
  const choosingSide = view.phase === 'psychic_setup' && view.amPsychic;
  const guessersLeft = view.players.filter(
    (player) => player.id !== view.psychicId && !view.lockedGuesserIds.includes(player.id),
  ).length;

  const winners = view.gameResult?.winners ?? [];
  const iWon = winners.includes(myId);
  const tied = pairs ? winners.length > 1 : winners.length === view.players.length;

  let tone: TurnBannerTone = 'other';
  let turnText: string;
  let hint: ReactNode;
  let tray: ReactNode;
  let buttons: ReactNode;

  if (gameOver) {
    tone = 'waiting';
    turnText = 'เกมจบแล้ว';
    hint = view.gameResult?.reason ?? 'เกมจบแล้ว';
  } else if (view.phase === 'psychic_setup') {
    if (view.amPsychic) {
      tone = 'you';
      turnText = 'คุณเป็นคนใบ้ — เลือกสเปกตรัม';
      hint = 'เลือกคู่คำที่คิดว่าใบ้ได้สนุกที่สุด แล้วเป้าจะเปิดให้คุณเห็นคนเดียว';
    } else {
      turnText = `${psychicName} กำลังเลือกสเปกตรัม`;
      hint = pairs
        ? `รอบนี้ ${psychicName} เป็นคนใบ้ — ที่เหลือหมุนเข็มของตัวเอง`
        : `รอบของ${activeLabel} — ${psychicName} เป็นคนใบ้`;
    }
  } else if (view.phase === 'clue') {
    if (view.amPsychic) {
      tone = 'you';
      turnText = 'ดูเป้าบนหน้าปัด แล้วส่งคำใบ้';
      hint = 'หนึ่งไอเดีย — ห้ามใช้คำที่ปลายสเปกตรัม และห้ามใส่ตัวเลข';
      tray = (
        <Input
          className="wl-clue-input"
          value={clueDraft}
          onChange={(event) => setClueDraft(event.target.value)}
          placeholder="เช่น พิซซ่า, ห้องเช่าห้องแรก"
          aria-label="คำใบ้"
          autoComplete="off"
          enterKeyHint="send"
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.nativeEvent.isComposing) submitClue();
          }}
        />
      );
      buttons = (
        <Button disabled={!clueDraft.trim()} onClick={submitClue}>
          ส่งคำใบ้
        </Button>
      );
    } else {
      turnText = `${psychicName} กำลังคิดคำใบ้`;
      hint = `${psychicName} เห็นเป้าอยู่คนเดียว — รอคำใบ้`;
    }
  } else if (view.phase === 'team_dial') {
    if (canTurnDial) {
      tone = 'you';
      turnText = 'หมุนเข็มให้ตรงคำใบ้';
      hint = pairs
        ? 'ลากเข็มบนหน้าปัด (หรือกดลูกศรซ้าย/ขวา) — เข็มนี้เห็นคนเดียวจนกว่าทุกคนจะล็อก'
        : 'ลากเข็มบนหน้าปัด (หรือกดลูกศรซ้าย/ขวา) — ใครในทีมก็ขยับได้ ตกลงกันแล้วค่อยล็อก';
      buttons = (
        <Button onClick={() => send({ type: 'confirm-dial' })}>
          <Icon name="lock" size={16} />
          ล็อกเข็ม
        </Button>
      );
    } else if (view.amPsychic) {
      tone = 'waiting';
      turnText = 'ใบ้แล้ว — ห้ามพูด ห้ามทำหน้า';
      hint = pairs ? `รออีก ${guessersLeft} คนหมุนเข็มของตัวเอง` : 'รอเพื่อนร่วมทีมหมุนเข็ม';
    } else if (pairs) {
      tone = 'waiting';
      turnText = `ล็อกเข็มแล้ว — รออีก ${guessersLeft} คน`;
      hint = 'เข็มของทุกคนจะเปิดพร้อมกันเมื่อล็อกครบ';
    } else {
      turnText = `${activeLabel}กำลังหมุนเข็ม`;
      hint = `ดูเข็มไว้ — เดี๋ยว${opposingLabel}ต้องทายว่าเป้าอยู่ซ้ายหรือขวาของมัน`;
    }
  } else if (view.phase === 'left_right') {
    if (view.canAct) {
      tone = 'you';
      turnText = 'เป้า 4 แต้มอยู่ซ้ายหรือขวาของเข็ม?';
      hint = 'ทายถูกได้ 1 แต้ม — เว้นแต่เข็มจะทับช่อง 4 พอดี';
      buttons = (
        <>
          <Button
            variant="secondary"
            onClick={() => send({ type: 'guess-left-right', guess: 'left' })}
          >
            <Icon name="arrowLeft" size={16} />
            ซ้าย
          </Button>
          <Button
            variant="secondary"
            onClick={() => send({ type: 'guess-left-right', guess: 'right' })}
          >
            ขวา
            <Icon name="arrowRight" size={16} />
          </Button>
        </>
      );
    } else {
      turnText = `${opposingLabel}กำลังทายซ้าย / ขวา`;
      hint = 'เข็มล็อกแล้ว — รอฝั่งตรงข้ามทายก่อนเปิดจอ';
    }
  } else {
    tone = 'waiting';
    turnText = reveal.busy ? 'เปิดจอ…' : 'เปิดจอแล้ว — ดูคะแนนรอบนี้';
    hint = !scoresShown
      ? 'กำลังเปิดจอ…'
      : pairs || !breakdown
        ? view.lastEvent
        : `${activeLabel} +${breakdown.activeScore} · ${opposingLabel} ${
            breakdown.opposingScore > 0
              ? 'ทายถูก +1'
              : breakdown.activeScore === 4
                ? 'ไม่ได้แต้ม (เข็มทับช่อง 4)'
                : 'ทายผิด'
          }${breakdown.bonusTurn ? ` · ${activeLabel}ได้ 4 และยังตามอยู่ เล่นต่อทันที` : ''}`;
    buttons = (
      <Button disabled={reveal.busy} onClick={() => send({ type: 'ack-reveal' })}>
        ไปรอบถัดไป
        <Icon name="arrowRight" size={16} />
      </Button>
    );
  }

  // ── The dial ──
  const mySeatIndex = view.playerOrder.indexOf(myId);
  const needles = (view.pairNeedles ?? []).map((needle) => ({
    id: needle.playerId,
    position: needle.position,
    color: wlSeatNeedleColor(view.playerOrder.indexOf(needle.playerId)),
  }));
  const screenOpen =
    view.screenOpen && (view.amPsychic || !revealing || reveal.stage !== 'needles');
  const sideGuess =
    !pairs && revealing && view.leftRightGuess && breakdown
      ? {
          side: view.leftRightGuess,
          team: opposingTeam,
          correct: scoresShown ? breakdown.opposingScore > 0 : null,
        }
      : null;

  const meta = pairs ? (
    `ผลัดกันใบ้ · รอบ ${Math.min(view.pairsRound + 1, view.pairsTotalRounds)}/${view.pairsTotalRounds}`
  ) : (
    <>
      โหมดทีม · ถึง 10 แต้ม
      {view.suddenDeath ? <span className="wl-meta-tag">Sudden death</span> : null}
    </>
  );

  const standings: StandingsRow[] = pairs
    ? [...view.players]
        .sort((a, b) => (view.playerScores[b.id] ?? 0) - (view.playerScores[a.id] ?? 0))
        .map((player, _index, sorted) => {
          const score = view.playerScores[player.id] ?? 0;
          return {
            id: player.id,
            playerId: player.id,
            name: player.name,
            isMe: player.id === myId,
            rank: 1 + sorted.filter((other) => (view.playerScores[other.id] ?? 0) > score).length,
            value: score,
          };
        })
    : [...view.players]
        .sort((a, b) => Number(winners.includes(b.id)) - Number(winners.includes(a.id)))
        .map((player) => {
          const team = player.team ?? 'orange';
          return {
            id: player.id,
            playerId: player.id,
            name: player.name,
            isMe: player.id === myId,
            rank: winners.includes(player.id) ? 1 : 2,
            value: view.scores[team],
            detail: (
              <span className="wl-end__team" data-team={team}>
                <span className="wl-end__pawn" aria-hidden />
                {WL_TEAM_LABEL[team]}
              </span>
            ),
          };
        });

  return (
    <>
      <GameTable
        className="wl-page wl-art"
        topBar={
          <GameTopBar
            title="Wavelength"
            meta={meta}
            turn={<TurnBanner tone={tone}>{turnText}</TurnBanner>}
            steps={
              <TurnSteps
                label="ลำดับในหนึ่งรอบ"
                current={gameOver ? null : view.phase}
                steps={[
                  { id: 'psychic_setup', label: 'เลือกสเปกตรัม' },
                  { id: 'clue', label: 'ส่งคำใบ้' },
                  { id: 'team_dial', label: 'หมุนเข็ม' },
                  { id: 'left_right', label: 'ทายซ้าย / ขวา' },
                  { id: 'reveal', label: 'เปิดจอ' },
                ]}
              />
            }
            onLeave={onLeave}
            onRestart={onRestart}
          />
        }
        seats={
          <WlSeats
            seats={seats}
            mode={view.mode}
            myId={myId}
            activeTeam={gameOver ? null : view.activeTeam}
            teamScores={teamScores}
          />
        }
        notice={
          suddenDeathNotice && !gameOver ? (
            <Notice onDismiss={() => setSuddenDeathNotice(false)}>
              เสมอกันที่ 10 แต้มขึ้นไป — sudden death ทีมละหนึ่งรอบ
            </Notice>
          ) : undefined
        }
        actions={
          <ActionBar
            className="wl-actions"
            hint={hint}
            tray={tray}
            steady
            ariaLabel="การกระทำในรอบนี้"
          >
            {buttons}
          </ActionBar>
        }
      >
        <div className="wl-fit">
          <div className="wl-stage">
            <div className="wl-clue" data-has-clue={view.clue != null}>
              <span className="wl-clue__by">
                <PlayerAvatar playerId={view.psychicId} name={psychicName} size={20} decorative />
                <span className="wl-clue__label">
                  {view.clue != null ? 'คำใบ้จาก' : 'คนใบ้'} {psychicName}
                </span>
              </span>
              <p className="wl-clue__text" aria-live="polite">
                {view.clue != null ? (
                  <>«{view.clue}»</>
                ) : view.phase === 'psychic_setup' ? (
                  'กำลังเลือกสเปกตรัม…'
                ) : (
                  'กำลังคิดคำใบ้…'
                )}
              </p>
            </div>
            <div className="wl-board" data-choosing={choosingSide || undefined}>
              <WavelengthDevice
                layout={DEFAULT_WAVELENGTH_LAYOUT}
                leftLabel={view.leftLabel}
                rightLabel={view.rightLabel}
                dial={view.pairNeedles ? null : (view.dial ?? (canTurnDial ? 0.5 : null))}
                dialColor={pairs ? wlSeatNeedleColor(mySeatIndex) : WL_NEEDLE_RED}
                needles={needles}
                needlesEnter={reveal.stage === 'needles'}
                target={view.target}
                screenOpen={screenOpen}
                scores={teamScores}
                showTeamScores={!pairs}
                rounds={
                  pairs
                    ? {
                        current: Math.min(view.pairsRound + 1, view.pairsTotalRounds),
                        total: view.pairsTotalRounds,
                      }
                    : null
                }
                markHit={!pairs && (revealing || gameOver) && scoresShown}
                sideGuess={sideGuess}
                interactive={canTurnDial}
                onDialChange={(position) => send({ type: 'set-dial', position })}
              />
              {choosingSide ? (
                <SpectrumChoices
                  sides={view.cardSides}
                  onChoose={(side) => send({ type: 'choose-card-side', side })}
                />
              ) : null}
            </div>
          </div>
        </div>
      </GameTable>

      {gameOver ? (
        <GameOverModal
          titleId={GAME_OVER_TITLE_ID}
          gameId="wavelength"
          onLeave={onLeave}
          onRestart={onRestart}
          tone={tied ? 'default' : iWon ? 'win' : 'lose'}
          panelClassName="wl-art"
        >
          <div className="wl-end">
            <h2 id={GAME_OVER_TITLE_ID} className="wl-end__title">
              {tied ? 'เสมอ' : iWon ? (pairs ? 'คุณชนะ!' : 'ทีมคุณชนะ!') : 'จบเกม'}
            </h2>
            {view.gameResult?.reason ? (
              <p className="wl-end__reason">{view.gameResult.reason}</p>
            ) : null}
            <Standings ariaLabel="ผลการแข่งขัน" rows={standings} />
          </div>
        </GameOverModal>
      ) : null}
    </>
  );
}
