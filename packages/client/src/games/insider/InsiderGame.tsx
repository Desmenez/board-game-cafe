import { useCallback, useState, type KeyboardEvent, type ReactNode } from 'react';
import type { InsiderAction, InsiderPlayerView } from 'shared';
import {
  ActionBar,
  GameTable,
  GameTopBar,
  SeatList,
  TurnBanner,
  type TurnBannerTone,
  TurnSteps,
} from '../../components/game-kit';
import { Button, Input } from '../../components/ui';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import { InsiderCompositionStage } from './components/InsiderCompositionStage';
import { InsiderGameOver } from './components/InsiderGameOver';
import {
  InsiderQuestionFeed,
  InsiderReadStage,
  InsiderRoleStage,
  InsiderSecretMemory,
  InsiderVoteStage,
} from './components/InsiderStages';
import { ROLE_TH } from './lib/roleMeta';
import './insider.css';

interface Props {
  gameState: InsiderPlayerView;
  myId: string;
  sendAction: (a: InsiderAction) => void;
  onLeave: () => void;
  onRestart?: () => void;
}

export function InsiderGame({ gameState: gs, myId, sendAction, onLeave, onRestart }: Props) {
  const send = useCallback((a: InsiderAction) => sendAction(a), [sendAction]);
  const [questionDraft, setQuestionDraft] = useState('');

  const finished = gs.gameResult != null;
  const phase = gs.phase;
  const isMaster = gs.masterId === myId;
  const isInsider = gs.you.yourRole === 'insider';
  const masterName = gs.players.find((p) => p.id === gs.masterId)?.name ?? '—';
  const nameOf = (id: string | undefined) => gs.players.find((p) => p.id === id)?.name ?? '—';

  const unanswered = gs.questionLog.filter((q) => q.answer == null).length;
  const masterMustAnswer = !finished && isMaster && phase === 'questioning' && unanswered > 0;
  useYourTurnToast(masterMustAnswer, phase === 'questioning');

  const showWord = gs.secretWord != null && gs.secretWord.length > 0;
  const showMemory =
    !finished &&
    showWord &&
    (phase === 'questioning' || phase === 'discussion') &&
    (isMaster || isInsider);

  const myDraft = gs.discussionDraftVotes?.[myId];
  const myVote = gs.finalVotes[myId];
  const canAsk = !finished && phase === 'questioning' && !isMaster;

  const ask = () => {
    const text = questionDraft.trim();
    if (text.length < 2) return;
    send({ type: 'ask_question', text });
    setQuestionDraft('');
  };

  /* ── Turn banner ── */
  let tone: TurnBannerTone = 'other';
  let turnText: string;
  let endsAtMs: number | null = null;
  if (finished) {
    tone = 'waiting';
    turnText = 'เกมจบแล้ว';
  } else if (phase === 'composition') {
    tone = gs.hasAcknowledgedComposition ? 'waiting' : 'you';
    turnText = gs.hasAcknowledgedComposition ? 'รอผู้เล่นคนอื่นรับทราบ' : 'ดูบทบาทในเกมนี้';
  } else if (phase === 'role_reveal') {
    tone = gs.hasAcknowledgedRole ? 'waiting' : 'you';
    turnText = gs.hasAcknowledgedRole ? 'รอผู้เล่นคนอื่นรับทราบ' : 'ดูบทบาทของคุณ';
  } else if (phase === 'master_reads') {
    tone = isMaster ? 'you' : 'other';
    turnText = isMaster ? 'ตาของคุณ — อ่านคำลับ' : `Master (${masterName}) กำลังอ่านคำลับ`;
  } else if (phase === 'insider_reads') {
    tone = isInsider ? 'you' : 'other';
    turnText = isInsider ? 'ตาของคุณ — จำคำลับ' : 'Insider กำลังอ่านคำลับ';
  } else if (phase === 'questioning') {
    tone = masterMustAnswer ? 'you' : isMaster ? 'waiting' : 'you';
    turnText = isMaster
      ? unanswered > 0
        ? `มีคำถามรอตอบ ${unanswered} ข้อ`
        : 'รอคำถามจากผู้เล่น'
      : 'ถามเพื่อหาคำลับ';
    endsAtMs = gs.questioningEndsAtMs;
  } else {
    tone = myVote == null ? 'you' : 'waiting';
    turnText = myVote == null ? 'โหวตจับ Insider' : 'รอผู้เล่นคนอื่นโหวต';
    endsAtMs = gs.discussionEndsAtMs;
  }

  /* ── Action bar ── */
  let hint: ReactNode = null;
  let tray: ReactNode = null;
  let buttons: ReactNode = null;
  if (finished) {
    hint = null;
  } else if (phase === 'composition') {
    /* The reveal carries its own button and progress. */
    hint = null;
  } else if (phase === 'role_reveal') {
    const p = gs.roleAcknowledgeProgress;
    hint = `รับทราบบทบาทแล้ว ${p?.current ?? 0}/${p?.total ?? gs.players.length}`;
    buttons = gs.hasAcknowledgedRole ? (
      <Button type="button" size="lg" disabled>
        รับทราบแล้ว — รอผู้เล่นคนอื่น
      </Button>
    ) : (
      <Button type="button" size="lg" onClick={() => send({ type: 'acknowledge_role' })}>
        รับทราบ พร้อมเล่น
      </Button>
    );
  } else if (phase === 'master_reads') {
    if (isMaster && showWord) {
      hint = 'อ่านคำลับให้แม่น แล้วกดไปต่อ';
      buttons = (
        <Button type="button" size="lg" onClick={() => send({ type: 'master_ack_word' })}>
          อ่านแล้ว — ไปต่อ
        </Button>
      );
    } else {
      hint = 'รอ Master กดยืนยันต่อ';
    }
  } else if (phase === 'insider_reads') {
    if (isInsider && showWord) {
      hint = 'อ่านให้แม่น — กด “จำแล้ว” เมื่อพร้อม';
      buttons = (
        <Button type="button" size="lg" onClick={() => send({ type: 'insider_ack_word' })}>
          จำแล้ว — เริ่มถามตอบ
        </Button>
      );
    } else if (isMaster) {
      hint = 'รอ Insider กด “จำแล้ว” เพื่อเริ่มรอบถาม-ตอบ';
    } else {
      hint = 'กรุณาหลีกมุมหรือหลับตา — รอ Insider กดยืนยัน';
    }
  } else if (phase === 'questioning') {
    if (canAsk) {
      tray = (
        <Input
          className="ins-ask"
          value={questionDraft}
          onChange={(e) => setQuestionDraft(e.target.value)}
          placeholder="เช่น มันเป็นสัตว์หรือไม่?"
          maxLength={400}
          aria-label="พิมพ์คำถามถึง Master"
          onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              ask();
            }
          }}
        />
      );
      buttons = (
        <Button type="button" size="lg" disabled={questionDraft.trim().length < 2} onClick={ask}>
          ถาม
        </Button>
      );
    } else {
      hint = 'Master ตอบได้แค่ ใช่ / ไม่ใช่ / ไม่รู้ / ถูกต้อง — กดปุ่มใต้แต่ละคำถาม';
    }
  } else if (myVote == null) {
    hint = `ยืนยันโหวตแล้ว ${gs.voteProgress.done}/${gs.voteProgress.total} คน · หมดเวลาจะนับเฉพาะคนที่กดยืนยัน`;
    buttons = (
      <Button
        type="button"
        size="lg"
        disabled={myDraft == null}
        onClick={() => send({ type: 'discussion_confirm_vote' })}
      >
        {myDraft == null ? 'เลือกผู้เล่นก่อน' : `ยืนยันโหวต ${nameOf(myDraft)}`}
      </Button>
    );
  } else {
    hint = `คุณยืนยันโหวตแล้ว — รอคนอื่น (${gs.voteProgress.done}/${gs.voteProgress.total})`;
  }

  /* ── Surface ── */
  let stage: ReactNode = null;
  if (phase === 'composition' && !finished) {
    stage = (
      <div className="ins-comp">
        <InsiderCompositionStage
          playerCount={gs.players.length}
          hasAcknowledged={gs.hasAcknowledgedComposition ?? false}
          progress={gs.compositionAcknowledgeProgress ?? { current: 0, total: gs.players.length }}
          onAcknowledge={() => send({ type: 'acknowledge_composition' })}
        />
      </div>
    );
  } else if (phase === 'role_reveal' && !finished) {
    stage = <InsiderRoleStage role={gs.you.yourRole} />;
  } else if ((phase === 'master_reads' || phase === 'insider_reads') && !finished) {
    stage = (
      <InsiderReadStage
        phase={phase}
        masterName={masterName}
        isMaster={isMaster}
        isInsider={isInsider}
        categoryLabel={gs.categoryLabel}
        secretWord={gs.secretWord}
      />
    );
  } else if (phase === 'questioning') {
    stage = (
      <div className="ins-stage">
        {showMemory ? (
          <InsiderSecretMemory secretWord={gs.secretWord!} categoryLabel={gs.categoryLabel} />
        ) : null}
        <InsiderQuestionFeed
          questionLog={gs.questionLog}
          isMaster={isMaster && !finished}
          send={send}
        />
      </div>
    );
  } else {
    stage = (
      <div className="ins-stage">
        {showMemory ? (
          <InsiderSecretMemory secretWord={gs.secretWord!} categoryLabel={gs.categoryLabel} />
        ) : null}
        <InsiderVoteStage
          gameState={gs}
          myId={myId}
          canVote={!finished && myVote == null}
          send={send}
        />
      </div>
    );
  }

  const intro = phase === 'composition' || phase === 'role_reveal';
  const voting = !finished && (phase === 'discussion' || phase === 'final_vote');

  return (
    <>
      <GameTable
        className="ins-page"
        topBar={
          <GameTopBar
            title="Insider"
            meta={phase === 'composition' ? undefined : `คุณคือ ${ROLE_TH[gs.you.yourRole]}`}
            turn={
              <TurnBanner tone={tone} endsAtMs={endsAtMs}>
                {turnText}
              </TurnBanner>
            }
            steps={
              intro ? undefined : (
                <TurnSteps
                  label="ลำดับของเกม"
                  current={
                    finished
                      ? null
                      : phase === 'master_reads' || phase === 'insider_reads'
                        ? 'reads'
                        : phase === 'questioning'
                          ? 'questioning'
                          : 'vote'
                  }
                  steps={[
                    { id: 'reads', label: 'อ่านคำลับ' },
                    { id: 'questioning', label: 'ถามหาคำลับ' },
                    { id: 'vote', label: 'โหวตจับ Insider' },
                  ]}
                />
              )
            }
            onLeave={onLeave}
            onRestart={onRestart}
          />
        }
        seats={
          <SeatList
            myId={myId}
            ariaLabel="สถานะผู้เล่น Insider"
            seats={gs.players.map((p) => {
              const confirmed = gs.finalVotes[p.id];
              const draft = gs.discussionDraftVotes?.[p.id];
              /* Who holds which role stays unsaid until the role cards are out. */
              const master = !intro && p.id === gs.masterId;
              let status: string | undefined = master ? 'Master' : undefined;
              if (voting) {
                const vote =
                  confirmed != null
                    ? `โหวต ${nameOf(confirmed)}`
                    : draft != null
                      ? `เล็ง ${nameOf(draft)}`
                      : 'ยังไม่เลือก';
                status = master ? `Master · ${vote}` : vote;
              }
              return {
                id: p.id,
                name: p.name,
                active:
                  !finished &&
                  ((phase === 'master_reads' && master) || (phase === 'questioning' && master)),
                status,
                trailing: voting ? (
                  <span className="ins-voted" data-done={confirmed != null}>
                    {confirmed != null ? '✓' : '…'}
                  </span>
                ) : master ? (
                  <span className="ins-master-tag">M</span>
                ) : undefined,
              };
            })}
          />
        }
        actions={
          <ActionBar className="ins-actions" hint={hint} tray={tray} steady>
            {buttons}
          </ActionBar>
        }
      >
        {stage}
      </GameTable>

      {finished && gs.gameOverReveal ? (
        <InsiderGameOver gameState={gs} myId={myId} onLeave={onLeave} onRestart={onRestart} />
      ) : null}
    </>
  );
}
