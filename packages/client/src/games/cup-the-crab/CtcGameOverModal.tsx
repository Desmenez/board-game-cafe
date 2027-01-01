import type { CupTheCrabPlayerView } from 'shared';
import { Standings } from '../../components/game-kit';
import { GameOverModal } from '../../components/game-shell';
import { startCupTheCrabWinCelebrationLoop } from '../../utils/winCelebration';
import { cupScoreOf } from './cardMeta';

type Props = {
  gameState: CupTheCrabPlayerView;
  myId: string;
  onLeave: () => void;
  onRestart?: () => void;
};

export function CtcGameOverModal({ gameState, myId, onLeave, onRestart }: Props) {
  const piles = gameState.allScorePiles ?? { [myId]: gameState.myScorePile };
  const winners = gameState.result?.winners ?? [];
  const iWon = winners.includes(myId);

  const scored = gameState.players
    .map((p) => {
      const pile = piles[p.id] ?? [];
      return { ...p, score: cupScoreOf(pile), cups: pile.filter((c) => c.kind === 'cup').length };
    })
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, 'th'));

  const rows = scored.map((p) => ({
    id: p.id,
    playerId: p.id,
    name: p.name,
    isMe: p.id === myId,
    rank: scored.filter((o) => o.score > p.score).length + 1,
    value: p.score,
    detail: `${p.cups} ถ้วย`,
  }));

  const winnerNames = winners
    .map((id) => gameState.players.find((p) => p.id === id)?.name ?? id)
    .join(' · ');

  return (
    <GameOverModal
      titleId="ctc-game-over-title"
      gameId="cup-the-crab"
      onLeave={onLeave}
      onRestart={onRestart}
      tone={iWon ? 'win' : 'default'}
      startCelebration={startCupTheCrabWinCelebrationLoop}
    >
      <div className="ctc-end">
        <p className="ctc-end__kicker">เกมจบแล้ว</p>
        <h2 id="ctc-game-over-title" className="ctc-end__title">
          {iWon ? 'ยินดีด้วย — คุณชนะ!' : 'สรุปผลการแข่งขัน'}
        </h2>
        {winnerNames ? (
          <p className="ctc-end__reason">
            ผู้ชนะ: <strong>{winnerNames}</strong>
          </p>
        ) : null}
        {gameState.result?.reason ? (
          <p className="ctc-end__reason">{gameState.result.reason}</p>
        ) : null}
        <Standings ariaLabel="อันดับคะแนนถ้วย" rows={rows} />
        <p className="ctc-end__note">นับเฉพาะถ้วยในกองคะแนน</p>
      </div>
    </GameOverModal>
  );
}
