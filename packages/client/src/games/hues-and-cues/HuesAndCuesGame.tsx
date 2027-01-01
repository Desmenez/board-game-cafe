import { useCallback, useMemo, useState, type KeyboardEvent, type ReactNode } from 'react';
import type { HuesAndCuesAction, HuesAndCuesCoord, HuesAndCuesPlayerView } from 'shared';
import { huesAndCuesCellHex, huesAndCuesCellLabel } from 'shared';
import {
  ActionBar,
  GameTable,
  GameTopBar,
  SeatList,
  Standings,
  TurnBanner,
  type TurnBannerTone,
  TurnSteps,
} from '../../components/game-kit';
import { GameOverModal } from '../../components/game-shell';
import { Button, Input } from '../../components/ui';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import { HuesBoardGrid } from './components/HuesBoardGrid';
import { HuesClues } from './components/HuesClues';
import type { MarkersMap } from './lib/boardHelpers';
import { formatRevealPts } from './lib/phaseCopy';
import './hues-and-cues.css';

type Props = {
  gameState: HuesAndCuesPlayerView;
  myId: string;
  sendAction: (a: HuesAndCuesAction) => void;
  onLeave: () => void;
  onRestart?: () => void;
};

const GAME_OVER_TITLE_ID = 'hac-game-over-title';

export function HuesAndCuesGame({ gameState: gs, myId, sendAction, onLeave, onRestart }: Props) {
  const send = useCallback((a: HuesAndCuesAction) => sendAction(a), [sendAction]);
  const playing = gs.phase === 'playing';
  const sub = gs.subPhase;

  /** Drafts and the picked cell belong to one step of one round. */
  const stepKey = `${gs.roundIndex}:${sub}`;
  const [draftStep, setDraftStep] = useState(stepKey);
  const [clue1Draft, setClue1Draft] = useState('');
  const [clue2Word1, setClue2Word1] = useState('');
  const [clue2Word2, setClue2Word2] = useState('');
  const [pick, setPick] = useState<HuesAndCuesCoord | null>(null);
  if (draftStep !== stepKey) {
    setDraftStep(stepKey);
    setClue1Draft('');
    setClue2Word1('');
    setClue2Word2('');
    setPick(null);
  }

  const canPlace1 = playing && !gs.amCueGiver && sub === 'guess1' && gs.guess1[myId] == null;
  const canPlace2 = playing && !gs.amCueGiver && sub === 'guess2' && gs.guess2[myId] == null;
  const placing = canPlace1 ? 1 : canPlace2 ? 2 : null;
  const pickingTarget =
    playing &&
    gs.amCueGiver &&
    sub === 'pick_target' &&
    gs.colorCard != null &&
    gs.colorCard.length > 0;
  const candidates = pickingTarget ? gs.colorCard : null;
  /** A picked cell only counts while there is something to confirm. */
  const selected = placing != null || pickingTarget ? pick : null;

  const myTurn =
    placing != null ||
    (playing && gs.amCueGiver && (sub === 'pick_target' || sub === 'clue1' || sub === 'clue2'));
  useYourTurnToast(myTurn, playing);

  const markersAtCell = useMemo((): MarkersMap => {
    const m: MarkersMap = new Map();
    const add = (c: HuesAndCuesCoord | null, id: string, round: 1 | 2) => {
      if (!c) return;
      const k = `${c.col},${c.row}`;
      m.set(k, [...(m.get(k) ?? []), { id, round }]);
    };
    for (const [id, c] of Object.entries(gs.guess1)) add(c, id, 1);
    for (const [id, c] of Object.entries(gs.guess2)) add(c, id, 2);
    return m;
  }, [gs.guess1, gs.guess2]);

  const cueName = gs.playerNames[gs.cueGiverId] ?? 'ผู้ให้คำใบ้';
  const pickLabel = pick ? huesAndCuesCellLabel(pick.col, pick.row) : null;
  const pickSwatch = pick ? (
    <span className="hac-pick" aria-label={`ช่องที่เลือก ${pickLabel}`}>
      <span
        className="hac-pick__swatch"
        style={{ backgroundColor: huesAndCuesCellHex(pick.col, pick.row) }}
        aria-hidden
      />
      <span className="hac-pick__code" lang="en">
        {pickLabel}
      </span>
    </span>
  ) : null;

  const clue2Text = clue2Word2.trim()
    ? `${clue2Word1.trim()} ${clue2Word2.trim()}`
    : clue2Word1.trim();
  const submitClue1 = () => {
    if (clue1Draft.trim()) send({ type: 'submit_clue1', text: clue1Draft });
  };
  const submitClue2 = () => {
    if (clue2Word1.trim()) send({ type: 'submit_clue2', text: clue2Text });
  };

  let tone: TurnBannerTone = 'other';
  let turnText: ReactNode = '';
  let hint: ReactNode = null;
  let tray: ReactNode = null;
  let buttons: ReactNode = null;

  if (!playing) {
    tone = 'waiting';
    turnText = 'เกมจบแล้ว';
    hint = gs.gameResult?.reason ?? null;
  } else if (sub === 'pick_target') {
    if (gs.amCueGiver) {
      tone = 'you';
      turnText = 'ตาของคุณ — เลือกสีจากบัตร';
      hint = 'เลือก 1 จาก 4 สี แล้วกดยืนยัน — ผู้ทายจะไม่เห็นบัตรนี้';
      tray = (
        <span className="hac-card" role="listbox" aria-label="สีบนบัตร">
          {(gs.colorCard ?? []).map((opt) => {
            const isSelected = pick?.col === opt.col && pick.row === opt.row;
            return (
              <button
                key={opt.label}
                type="button"
                role="option"
                aria-selected={isSelected}
                aria-label={`สี ${opt.label}`}
                className="hac-card__option"
                style={{ backgroundColor: opt.hex }}
                onClick={() => setPick({ col: opt.col, row: opt.row })}
              >
                <span className="hac-card__code" lang="en">
                  {opt.label}
                </span>
              </button>
            );
          })}
        </span>
      );
      buttons = (
        <Button
          size="lg"
          disabled={pick == null}
          onClick={() => {
            if (pick) send({ type: 'pick_target', col: pick.col, row: pick.row });
          }}
        >
          {pickLabel ? `ยืนยันสี ${pickLabel}` : 'เลือกสีก่อน'}
        </Button>
      );
    } else {
      turnText = `รอ ${cueName} เลือกสี`;
      hint = `รอ ${cueName} เลือกสีจากบัตร…`;
    }
  } else if (sub === 'clue1') {
    if (gs.amCueGiver) {
      tone = 'you';
      turnText = 'ตาของคุณ — ส่งคำใบ้แรก (หนึ่งคำ)';
      hint = 'ห้ามใช้ชื่อสีพื้นฐาน';
      tray = (
        <Input
          className="hac-input"
          value={clue1Draft}
          onChange={(e) => setClue1Draft(e.target.value)}
          placeholder="เช่น มะนาว"
          aria-label="คำใบ้หนึ่งคำ"
          autoComplete="off"
          enterKeyHint="send"
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing) submitClue1();
          }}
        />
      );
      buttons = (
        <Button size="lg" disabled={!clue1Draft.trim()} onClick={submitClue1}>
          ส่งคำใบ้
        </Button>
      );
    } else {
      turnText = `รอ ${cueName} ส่งคำใบ้แรก`;
      hint = 'รอผู้ให้คำใบ้ส่งคำแรก…';
    }
  } else if (sub === 'clue2') {
    if (gs.amCueGiver) {
      tone = 'you';
      turnText = 'ตาของคุณ — ส่งคำใบ้ที่สอง (1–2 คำ)';
      hint = 'ห้ามชื่อสีพื้นฐาน · ข้าม = ผู้ทายไม่วางรอบ 2';
      const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
        e.preventDefault();
        submitClue2();
      };
      tray = (
        <>
          <Input
            className="hac-input hac-input--half"
            value={clue2Word1}
            onChange={(e) => setClue2Word1(e.target.value)}
            placeholder="คำแรก (จำเป็น)"
            aria-label="คำใบ้รอบสอง คำแรก"
            autoComplete="off"
            onKeyDown={onKey}
          />
          <Input
            className="hac-input hac-input--half"
            value={clue2Word2}
            onChange={(e) => setClue2Word2(e.target.value)}
            placeholder="คำที่สอง (ไม่บังคับ)"
            aria-label="คำใบ้รอบสอง คำที่สอง ไม่บังคับ"
            autoComplete="off"
            enterKeyHint="send"
            onKeyDown={onKey}
          />
        </>
      );
      buttons = (
        <>
          <Button size="lg" variant="secondary" onClick={() => send({ type: 'skip_clue2' })}>
            ข้าม (ไม่ทายรอบ 2)
          </Button>
          <Button size="lg" disabled={!clue2Word1.trim()} onClick={submitClue2}>
            ส่งคำใบ้
          </Button>
        </>
      );
    } else {
      turnText = `รอ ${cueName} ส่งคำใบ้ที่ 2`;
      hint = 'รอผู้ให้คำใบ้ส่งคำที่สอง หรือข้าม (ข้าม = ไม่ทายรอบ 2)';
    }
  } else if (sub === 'guess1' || sub === 'guess2') {
    const round = sub === 'guess1' ? 1 : 2;
    const done = round === 1 ? gs.progress.guess1Done : gs.progress.guess2Done;
    const total = round === 1 ? gs.progress.guess1Total : gs.progress.guess2Total;
    if (placing != null) {
      tone = 'you';
      turnText = `ตาของคุณ — วางมาร์กเกอร์รอบ ${round}`;
      hint = `แตะช่องสีบนกระดาน แล้วกดยืนยัน · วางแล้ว ${done}/${total}`;
      tray = pickSwatch;
      buttons = (
        <Button
          size="lg"
          disabled={pick == null}
          onClick={() => {
            if (!pick) return;
            send({
              type: placing === 1 ? 'place_guess1' : 'place_guess2',
              col: pick.col,
              row: pick.row,
            });
          }}
        >
          {pickLabel ? `วางมาร์กเกอร์ที่ ${pickLabel}` : 'เลือกช่องก่อน'}
        </Button>
      );
    } else {
      tone = 'waiting';
      turnText = gs.amCueGiver ? 'รอผู้ทายวางมาร์กเกอร์' : 'รอผู้ทายคนอื่น';
      hint = `ผู้ทายกำลังวางมาร์กเกอร์… ${done}/${total}`;
    }
  } else {
    tone = 'waiting';
    turnText = 'เปิดเฉลย';
    hint =
      'คะแนนผู้ทายต่อมาร์กเกอร์: +3 ตรงช่อง · +2 ในกรอบ 3×3 (ห่างสูงสุด 1 ช่อง) · +1 ห่าง 2 ช่อง';
    buttons = (
      <Button size="lg" onClick={() => send({ type: 'continue_after_reveal' })}>
        {gs.roundIndex + 1 >= gs.totalRounds ? 'จบเกม' : 'ไปรอบถัดไป'}
      </Button>
    );
  }

  const reveal = sub === 'reveal' && gs.target != null;
  const breakdown = reveal ? gs.revealBreakdown : null;
  const cueGiverSeesTarget = playing && gs.amCueGiver && gs.target != null && !reveal;

  const result = gs.gameResult;
  const winners = new Set(result?.winners ?? []);
  const iWon = winners.has(myId);
  const finalScores = result?.scores ?? gs.scores;
  const ranked = gs.playerOrder
    .map((id) => ({ id, name: gs.playerNames[id] ?? id, score: finalScores[id] ?? 0 }))
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, 'th'));

  return (
    <>
      <GameTable
        className="hac-page"
        topBar={
          <GameTopBar
            title="Hues and Cues"
            meta={playing ? `รอบ ${gs.roundIndex + 1}/${gs.totalRounds}` : 'เกมจบแล้ว'}
            turn={<TurnBanner tone={tone}>{turnText}</TurnBanner>}
            steps={
              <TurnSteps
                label="ลำดับในหนึ่งรอบ"
                current={playing ? sub : null}
                steps={[
                  { id: 'pick_target', label: 'เลือกสี' },
                  { id: 'clue1', label: 'คำใบ้ 1' },
                  { id: 'guess1', label: 'ทายรอบ 1' },
                  { id: 'clue2', label: 'คำใบ้ 2' },
                  { id: 'guess2', label: 'ทายรอบ 2' },
                  { id: 'reveal', label: 'เฉลย' },
                ]}
              />
            }
            onLeave={onLeave}
            onRestart={onRestart}
          />
        }
        seats={
          <SeatList
            myId={myId}
            ariaLabel="ลำดับผู้เล่น Hues and Cues"
            seats={gs.playerOrder.map((id) => {
              const isCue = id === gs.cueGiverId;
              const gain = breakdown
                ? isCue
                  ? breakdown.cueGiverRoundGain
                  : breakdown.byPlayer[id]?.roundTotal
                : undefined;
              const placed =
                sub === 'guess1'
                  ? gs.guess1[id] != null
                  : sub === 'guess2'
                    ? gs.guess2[id] != null
                    : null;
              return {
                id,
                name: gs.playerNames[id] ?? id,
                active: playing && isCue,
                status: isCue
                  ? 'ผู้ใบ้'
                  : placed == null || !playing
                    ? undefined
                    : placed
                      ? 'วางแล้ว'
                      : 'กำลังเลือก…',
                trailing: (
                  <span className="hac-score" aria-label={`${gs.scores[id] ?? 0} คะแนน`}>
                    {gain !== undefined ? (
                      <span className="hac-score__gain">{formatRevealPts(gain)}</span>
                    ) : null}
                    <span className="hac-score__total">{gs.scores[id] ?? 0}</span>
                  </span>
                ),
              };
            })}
          />
        }
        actions={
          <ActionBar
            className={
              playing && gs.amCueGiver && sub === 'clue2'
                ? 'hac-actions hac-actions--stack'
                : 'hac-actions'
            }
            hint={hint}
            tray={tray}
            steady
          >
            {buttons}
          </ActionBar>
        }
      >
        <div className="hac-stage">
          <HuesClues gs={gs} />
          <HuesBoardGrid
            gs={gs}
            myId={myId}
            markersAtCell={markersAtCell}
            placing={placing}
            candidates={candidates}
            selected={selected}
            onSelect={(col, row) => setPick({ col, row })}
            showScores={reveal || !playing}
            showTargetRing={reveal || (!playing && gs.target != null)}
            showCueGiverTargetRing={cueGiverSeesTarget}
            showScoreFootprint={gs.target != null && (reveal || cueGiverSeesTarget || !playing)}
          />
        </div>
      </GameTable>

      {!playing && result ? (
        <GameOverModal
          titleId={GAME_OVER_TITLE_ID}
          gameId="hues-and-cues"
          onLeave={onLeave}
          onRestart={onRestart}
          tone={iWon ? 'win' : 'default'}
        >
          <div className="hac-end">
            <h2 id={GAME_OVER_TITLE_ID} className="hac-end__title">
              {iWon ? 'ยินดีด้วย — คุณชนะ!' : 'สรุปผลการแข่งขัน'}
            </h2>
            {result.reason ? <p className="hac-end__reason">{result.reason}</p> : null}
            {winners.size > 0 ? (
              <p className="hac-end__reason">
                ผู้ชนะ:{' '}
                <strong>{[...winners].map((id) => gs.playerNames[id] ?? id).join(' · ')}</strong>
              </p>
            ) : null}
            <Standings
              ariaLabel="อันดับคะแนน"
              rows={ranked.map((row) => ({
                id: row.id,
                playerId: row.id,
                name: row.name,
                isMe: row.id === myId,
                rank: 1 + ranked.filter((other) => other.score > row.score).length,
                value: row.score,
              }))}
            />
          </div>
        </GameOverModal>
      ) : null}
    </>
  );
}
