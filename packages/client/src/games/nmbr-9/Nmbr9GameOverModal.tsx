import type { Nmbr9PlayerView } from 'shared';
import { Standings } from '../../components/game-kit';
import { GameOverModal } from '../../components/game-shell';
import { startWinCelebrationLoop } from '../../utils/winCelebration';

type Props = {
  gameState: Nmbr9PlayerView;
  myId: string;
  onLeave: () => void;
  onRestart?: () => void;
};

export function Nmbr9GameOverModal({ gameState, myId, onLeave, onRestart }: Props) {
  const winners = gameState.result?.winners ?? [];
  const iWon = winners.includes(myId);
  const solo = gameState.players.length === 1;

  const scored = [...gameState.players].sort(
    (a, b) => b.score - a.score || a.name.localeCompare(b.name, 'th'),
  );

  const rows = scored.map((p) => {
    const levels = Object.keys(p.scoreByLevel)
      .map(Number)
      .filter((l) => l > 0)
      .sort((a, b) => a - b);
    const detail =
      levels.length === 0
        ? 'ชั้น 0 เท่านั้น'
        : levels.map((l) => `L${l}: ${p.scoreByLevel[l] ?? 0}`).join(' · ');
    return {
      id: p.id,
      playerId: p.id,
      name: p.name,
      isMe: p.id === myId,
      rank: scored.filter((o) => o.score > p.score).length + 1,
      value: p.score,
      detail,
    };
  });

  const winnerNames = winners
    .map((id) => gameState.players.find((p) => p.id === id)?.name ?? id)
    .join(' · ');

  let title = 'สรุปผลการแข่งขัน';
  if (solo) {
    title = gameState.soloExcellent ? 'ยอดเยี่ยม — ครบ 100 ขึ้นไป!' : 'จบเกมเดี่ยว';
  } else if (iWon) {
    title = winners.length > 1 ? 'ยินดีด้วย — ชนะร่วม!' : 'ยินดีด้วย — คุณชนะ!';
  }

  return (
    <GameOverModal
      titleId="n9-game-over-title"
      gameId="nmbr-9"
      onLeave={onLeave}
      onRestart={onRestart}
      tone={iWon || (solo && gameState.soloExcellent) ? 'win' : 'default'}
      startCelebration={startWinCelebrationLoop}
    >
      <div className="n9-end">
        <p className="n9-end__kicker">เกมจบแล้ว</p>
        <h2 id="n9-game-over-title" className="n9-end__title">
          {title}
        </h2>
        {!solo && winnerNames ? (
          <p className="n9-end__reason">
            ผู้ชนะ: <strong>{winnerNames}</strong>
          </p>
        ) : null}
        {gameState.result?.reason ? (
          <p className="n9-end__reason">{gameState.result.reason}</p>
        ) : null}
        <Standings ariaLabel="อันดับคะแนน NMBR 9" rows={rows} />
        <p className="n9-end__note">คะแนน = ตัวเลข × ชั้น · ชั้น 0 ได้ 0</p>
      </div>
    </GameOverModal>
  );
}
