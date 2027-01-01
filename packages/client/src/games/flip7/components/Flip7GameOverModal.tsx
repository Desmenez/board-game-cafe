import type { Flip7PlayerView } from 'shared';
import { Standings } from '../../../components/game-kit';
import { GameOverModal } from '../../../components/game-shell';
import { buildFlip7GameOverBoard } from '../lib/flip7Ui';

type Props = {
  gameState: Flip7PlayerView;
  myId: string;
  onLeave: () => void;
  onRestart?: () => void;
};

export function Flip7GameOverModal({ gameState, myId, onLeave, onRestart }: Props) {
  const result = gameState.gameResult;
  if (!result) return null;
  const board = buildFlip7GameOverBoard(gameState.players, result.winners);
  const winners = board.filter((r) => r.isWinner);
  const iWon = result.winners.includes(myId);

  return (
    <GameOverModal
      titleId="f7-game-over-title"
      gameId="flip7"
      onLeave={onLeave}
      onRestart={onRestart}
      tone={iWon ? 'win' : 'lose'}
    >
      <div className="f7-over">
        <p className="f7-over__kicker">{iWon ? 'คุณชนะ' : 'เกมจบแล้ว'}</p>
        <h2 id="f7-game-over-title" className="f7-over__title">
          {winners.length === 0 ? '—' : `${winners.map((w) => w.name).join(' · ')} ชนะ`}
        </h2>
        <p className="f7-over__reason">{result.reason}</p>
        <Standings
          ariaLabel={`คะแนนรวม (เป้าหมาย ${gameState.targetScore} แต้ม)`}
          rows={board.map((row) => ({
            id: row.id,
            playerId: row.id,
            name: row.name,
            isMe: row.id === myId,
            rank: row.place,
            value: `${row.totalScore} แต้ม`,
          }))}
        />
      </div>
    </GameOverModal>
  );
}
