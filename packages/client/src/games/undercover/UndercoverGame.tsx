import { useCallback, useState, type ReactNode } from 'react';
import type { UndercoverAction, UndercoverPlayerView } from 'shared';
import {
  ActionBar,
  GameDialog,
  GameTable,
  GameTopBar,
  SeatList,
  TurnBanner,
  type TurnBannerTone,
  TurnSteps,
} from '../../components/game-kit';
import { GameOverModal } from '../../components/game-shell';
import { Button } from '../../components/ui';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import { UcGameOver } from './components/UcGameOver';
import {
  UcClueStage,
  UcDiscussionStage,
  UcEliminationStage,
  UcMrWhiteGuessStage,
  UcRoleRevealStage,
  UcVoteStage,
  UcWordCard,
} from './components/UcStages';
import './undercover.css';

type Props = {
  gameState: UndercoverPlayerView;
  myId: string;
  isHost: boolean;
  sendAction: (action: unknown) => void;
  onLeave: () => void;
  onRestart?: () => void;
};

const GAME_OVER_TITLE_ID = 'undercover-game-over-title';

export function UndercoverGame({
  gameState: view,
  myId,
  isHost,
  sendAction,
  onLeave,
  onRestart,
}: Props) {
  const send = useCallback((a: UndercoverAction) => sendAction(a), [sendAction]);
  const { phase, clueTurn } = view;

  /** The vote being lined up: kept with the ballot it was picked on. */
  const ballotKey = `${view.roundNo}:${phase}`;
  const [pick, setPick] = useState<{ ballot: string; id: string } | null>(null);
  const voteTarget = pick != null && pick.ballot === ballotKey ? pick.id : null;
  /** The elimination result this viewer has already acknowledged. */
  const [ackedKey, setAckedKey] = useState<string | null>(null);
  const [guess, setGuess] = useState('');

  const isMyClueTurn = phase === 'clue_round' && clueTurn.currentPlayerId === myId;
  useYourTurnToast(isMyClueTurn, phase === 'clue_round');

  const playing = phase !== 'role_reveal' && phase !== 'game_over';
  const elimKey = `${view.roundNo}:${view.eliminationReveal?.playerId ?? 'none'}`;
  const elimAcked = ackedKey === elimKey;
  const submitGuess = () => {
    const text = guess.trim();
    if (text) send({ type: 'mr_white_guess', text });
  };

  let tone: TurnBannerTone = 'waiting';
  let turnText: ReactNode = '';
  let endsAtMs: number | null = null;
  let hint: ReactNode = null;
  let buttons: ReactNode = null;
  let stage: ReactNode = null;

  if (phase === 'role_reveal') {
    const acked = view.you.hasAcknowledgedRole;
    tone = acked ? 'waiting' : 'you';
    turnText = acked ? 'รอทุกคนดูคำของตัวเอง' : 'เปิดดูคำของคุณ แล้วกดรับทราบ';
    hint = `รับทราบแล้ว ${view.roleAcknowledgeProgress.current}/${view.roleAcknowledgeProgress.total} คน`;
    stage = <UcRoleRevealStage view={view} />;
    buttons = (
      <Button
        variant="primary"
        size="lg"
        disabled={acked}
        onClick={() => send({ type: 'acknowledge_role' })}
      >
        {acked ? 'รับทราบแล้ว' : 'รับทราบ'}
      </Button>
    );
  } else if (phase === 'clue_round') {
    tone = isMyClueTurn ? 'you' : 'other';
    turnText = isMyClueTurn
      ? 'ตาของคุณ — พูดคำใบ้ แล้วกดเสร็จ'
      : `ตาของ ${clueTurn.currentPlayerName ?? '—'} ให้คำใบ้`;
    endsAtMs = view.timerEnabled ? view.clueEndsAtMs : null;
    hint = isMyClueTurn ? view.lastEvent : `รอ ${clueTurn.currentPlayerName ?? '—'} ให้คำใบ้…`;
    stage = <UcClueStage view={view} myId={myId} />;
    buttons =
      isMyClueTurn || isHost ? (
        <>
          {isHost ? (
            <Button
              variant="secondary"
              size="lg"
              onClick={() => send({ type: 'host_skip_player' })}
            >
              ข้ามผู้เล่น (หัวห้อง)
            </Button>
          ) : null}
          {isMyClueTurn ? (
            <Button variant="primary" size="lg" onClick={() => send({ type: 'complete_clue' })}>
              เสร็จแล้ว
            </Button>
          ) : null}
        </>
      ) : null;
  } else if (phase === 'discussion') {
    tone = isHost ? 'you' : 'waiting';
    turnText = isHost ? 'อภิปราย — กดเริ่มโหวตเมื่อพร้อม' : 'อภิปราย — หาคนที่น่าสงสัย';
    endsAtMs = view.timerEnabled ? view.discussionEndsAtMs : null;
    hint = isHost ? view.lastEvent : 'รอหัวห้องเริ่มโหวต…';
    stage = <UcDiscussionStage players={view.players} myId={myId} />;
    buttons = isHost ? (
      <Button variant="primary" size="lg" onClick={() => send({ type: 'start_voting' })}>
        เริ่มโหวต
      </Button>
    ) : null;
  } else if (phase === 'secret_vote' || phase === 'tie_break_vote') {
    const canVote = !view.yourVoteSubmitted && !view.you.eliminated;
    const targetName = view.players.find((p) => p.id === voteTarget)?.name;
    tone = canVote ? 'you' : 'waiting';
    turnText = canVote
      ? phase === 'tie_break_vote'
        ? 'โหวตซ้ำ — เลือกคนที่จะคัดออก'
        : 'โหวตลับ — เลือกคนที่จะคัดออก'
      : 'รอผู้เล่นคนอื่นโหวต';
    hint = `โหวตแล้ว ${view.voteProgress.done}/${view.voteProgress.total} คน`;
    stage = (
      <UcVoteStage
        view={view}
        myId={myId}
        selected={voteTarget}
        onSelect={(id) => setPick({ ballot: ballotKey, id })}
      />
    );
    buttons = canVote ? (
      <Button
        variant="primary"
        size="lg"
        disabled={voteTarget == null}
        onClick={() => {
          if (voteTarget != null) send({ type: 'cast_vote', targetId: voteTarget });
        }}
      >
        {targetName != null ? `โหวตคัดออก ${targetName}` : 'เลือกคนที่จะคัดออก'}
      </Button>
    ) : null;
  } else if (phase === 'elimination') {
    tone = elimAcked ? 'waiting' : 'you';
    turnText = elimAcked ? 'รอทุกคนรับทราบผล' : 'ผลการคัดออก — กดรับทราบเพื่อไปต่อ';
    hint = `รับทราบแล้ว ${view.eliminationAckProgress.current}/${view.eliminationAckProgress.total} คน`;
    stage = view.eliminationReveal ? (
      <UcEliminationStage view={view} myId={myId} />
    ) : (
      <section className="uc-stage">
        <h2 className="uc-stage__title">ผลการคัดออก</h2>
        <p className="uc-stage__lead">คนที่ถูกคัดออกทายคำไม่ถูก — กดรับทราบเพื่อเล่นต่อ</p>
      </section>
    );
    buttons = (
      <Button
        variant="primary"
        size="lg"
        disabled={elimAcked}
        onClick={() => {
          setAckedKey(elimKey);
          send({ type: 'ack_elimination' });
        }}
      >
        {elimAcked ? 'รับทราบแล้ว' : 'รับทราบ'}
      </Button>
    );
  } else if (phase === 'mr_white_guess') {
    tone = view.mrWhiteGuessPrompt ? 'you' : 'waiting';
    turnText = view.mrWhiteGuessPrompt ? 'ทายคำลับของคนธรรมดา' : 'รอคนที่ถูกคัดออกทายคำ';
    hint = view.lastEvent;
    stage = (
      <UcMrWhiteGuessStage
        prompt={view.mrWhiteGuessPrompt}
        text={guess}
        onChange={setGuess}
        onSubmit={submitGuess}
      />
    );
    buttons = view.mrWhiteGuessPrompt ? (
      <Button variant="primary" size="lg" disabled={!guess.trim()} onClick={submitGuess}>
        ส่งคำตอบ
      </Button>
    ) : null;
  } else {
    turnText = 'เกมจบแล้ว';
    hint = view.gameResult?.reason ?? null;
  }

  const iWon = view.gameResult?.winners.includes(myId) ?? false;

  return (
    <>
      <GameTable
        className="uc-page"
        topBar={
          <GameTopBar
            title="Undercover"
            meta={`รอบ ${view.roundNo} · หมวด ${view.categoryLabel}`}
            turn={
              <TurnBanner tone={tone} endsAtMs={endsAtMs}>
                {turnText}
              </TurnBanner>
            }
            steps={
              phase === 'role_reveal' ? undefined : (
                <TurnSteps
                  label="ลำดับในหนึ่งรอบ"
                  current={
                    phase === 'clue_round' || phase === 'discussion'
                      ? phase
                      : phase === 'secret_vote' || phase === 'tie_break_vote'
                        ? 'vote'
                        : phase === 'elimination' || phase === 'mr_white_guess'
                          ? 'elimination'
                          : null
                  }
                  steps={[
                    { id: 'clue_round', label: 'ใบ้คำ' },
                    { id: 'discussion', label: 'อภิปราย' },
                    { id: 'vote', label: 'โหวต' },
                    { id: 'elimination', label: 'คัดออก' },
                  ]}
                />
              )
            }
            actions={
              view.allowRecheckRole && playing ? (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => send({ type: 'recheck_role' })}
                >
                  ดูคำของฉัน
                </Button>
              ) : null
            }
            onLeave={onLeave}
            onRestart={isHost ? onRestart : undefined}
          />
        }
        seats={
          <SeatList
            myId={myId}
            ariaLabel="สถานะผู้เล่น Undercover"
            seats={view.players.map((p) => ({
              id: p.id,
              name: p.name,
              muted: p.eliminated,
              mutedLabel: p.eliminated ? 'ออก' : undefined,
              active: phase === 'clue_round' && clueTurn.currentPlayerId === p.id,
              status:
                phase === 'role_reveal'
                  ? p.hasAcknowledgedRole
                    ? 'ดูคำแล้ว'
                    : 'กำลังดูคำ…'
                  : phase === 'clue_round' && clueTurn.currentPlayerId === p.id
                    ? 'กำลังให้คำใบ้'
                    : p.id === view.hostId
                      ? 'หัวห้อง'
                      : undefined,
            }))}
          />
        }
        actions={
          <ActionBar className="uc-actions" hint={hint} steady>
            {buttons}
          </ActionBar>
        }
      >
        {stage}
      </GameTable>

      <GameDialog
        open={view.recheckRoleView != null}
        onClose={() => send({ type: 'dismiss_recheck_role' })}
        title="คำของคุณ"
        actions={
          <Button type="button" onClick={() => send({ type: 'dismiss_recheck_role' })}>
            ปิด
          </Button>
        }
      >
        {view.recheckRoleView ? <UcWordCard word={view.recheckRoleView.secretWord} /> : null}
      </GameDialog>

      {phase === 'game_over' ? (
        <GameOverModal
          titleId={GAME_OVER_TITLE_ID}
          gameId="undercover"
          onLeave={onLeave}
          onRestart={isHost ? onRestart : undefined}
          tone={iWon ? 'win' : 'lose'}
        >
          <UcGameOver view={view} myId={myId} titleId={GAME_OVER_TITLE_ID} />
        </GameOverModal>
      ) : null}
    </>
  );
}
