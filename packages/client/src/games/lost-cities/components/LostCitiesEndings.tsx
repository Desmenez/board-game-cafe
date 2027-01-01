import type { LostCitiesPlayerView, LostCitiesRoundScore } from 'shared';
import { GameDialog, Standings } from '../../../components/game-kit';
import { GameOverModal } from '../../../components/game-shell';
import { Button } from '../../../components/ui';
import { LostCitiesScoreBreakdown } from './LostCitiesScoreBreakdown';

type RoundProps = {
  score: LostCitiesRoundScore;
  colours: readonly string[];
  myId: string;
  alreadyAcked: boolean;
  waitingNames: string[];
  onAck: () => void;
};

export function LostCitiesRoundEnd({
  score,
  colours,
  myId,
  alreadyAcked,
  waitingNames,
  onAck,
}: RoundProps) {
  return (
    <GameDialog
      open
      onClose={() => {}}
      dismissible={false}
      title={`จบรอบ ${score.roundNumber}`}
      className="lc-dialog"
      actions={
        <Button type="button" size="lg" disabled={alreadyAcked} onClick={onAck}>
          {alreadyAcked
            ? `รอ ${waitingNames.length > 0 ? waitingNames.join(', ') : 'คู่แข่ง'}…`
            : 'รอบถัดไป'}
        </Button>
      }
    >
      <LostCitiesScoreBreakdown score={score} myId={myId} colours={colours} />
    </GameDialog>
  );
}

type OverProps = {
  view: LostCitiesPlayerView;
  myId: string;
  onLeave: () => void;
  onRestart?: () => void;
};

export function LostCitiesGameOver({ view, myId, onLeave, onRestart }: OverProps) {
  const winners = new Set(view.result?.winners ?? []);
  const sorted = [...view.players].sort((a, b) => b.totalScore - a.totalScore);

  return (
    <GameOverModal
      titleId="lc-game-over"
      gameId="lost-cities"
      onLeave={onLeave}
      onRestart={onRestart}
      tone={winners.has(myId) ? 'win' : 'lose'}
    >
      <div className="lc-over">
        <h2 id="lc-game-over" className="lc-over__title">
          {winners.size > 1 ? 'เสมอ' : winners.has(myId) ? 'คุณชนะ!' : 'เกมจบแล้ว'}
        </h2>
        {view.result?.reason ? <p className="lc-over__reason">{view.result.reason}</p> : null}
        <Standings
          ariaLabel="คะแนนรวม"
          rows={sorted.map((p) => ({
            id: p.id,
            playerId: p.id,
            name: p.name,
            isMe: p.id === myId,
            rank: sorted.findIndex((x) => x.totalScore === p.totalScore) + 1,
            detail: winners.has(p.id) ? (winners.size > 1 ? 'เสมอ' : 'ชนะ') : undefined,
            value: `${p.totalScore} แต้ม`,
          }))}
        />
        {view.roundScores.map((round) => (
          <LostCitiesScoreBreakdown
            key={round.roundNumber}
            score={round}
            myId={myId}
            colours={view.colours}
          />
        ))}
      </div>
    </GameOverModal>
  );
}
