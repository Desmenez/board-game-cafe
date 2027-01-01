import type { DixitPlayerView } from 'shared';
import { Standings } from '../../components/game-kit';
import { GameOverModal } from '../../components/game-shell';

type OverProps = {
  view: DixitPlayerView;
  myId: string;
  onLeave: () => void;
  onRestart?: () => void;
};

export function DixitGameOver({ view, myId, onLeave, onRestart }: OverProps) {
  const winners = new Set(view.result?.winners ?? []);
  const iWin = winners.has(myId);

  if (view.teams) {
    const sorted = [...view.teams].sort((a, b) => b.score - a.score);
    return (
      <GameOverModal
        titleId="dx-game-over"
        gameId="dixit"
        onLeave={onLeave}
        onRestart={onRestart}
        tone={iWin ? 'win' : 'lose'}
      >
        <div className="dx-over">
          <h2 id="dx-game-over" className="dx-over__title">
            {winners.size > 2 ? 'เสมอ' : iWin ? 'ทีมคุณชนะ!' : 'เกมจบแล้ว'}
          </h2>
          {view.result?.reason ? <p className="dx-over__reason">{view.result.reason}</p> : null}
          <Standings
            ariaLabel="อันดับทีม"
            rows={sorted.map((t) => ({
              id: t.id,
              name: t.name,
              isMe: t.memberIds.includes(myId),
              rank: sorted.findIndex((x) => x.score === t.score) + 1,
              detail: t.memberIds
                .map((id) => view.players.find((p) => p.id === id)?.name ?? id)
                .join(' · '),
              value: `${t.score} แต้ม`,
            }))}
          />
        </div>
      </GameOverModal>
    );
  }

  const sorted = [...view.players].sort((a, b) => b.score - a.score);
  return (
    <GameOverModal
      titleId="dx-game-over"
      gameId="dixit"
      onLeave={onLeave}
      onRestart={onRestart}
      tone={iWin ? 'win' : 'lose'}
    >
      <div className="dx-over">
        <h2 id="dx-game-over" className="dx-over__title">
          {winners.size > 1 ? 'เสมอ' : iWin ? 'คุณชนะ!' : 'เกมจบแล้ว'}
        </h2>
        {view.result?.reason ? <p className="dx-over__reason">{view.result.reason}</p> : null}
        <Standings
          ariaLabel="อันดับคะแนน"
          rows={sorted.map((p) => ({
            id: p.id,
            playerId: p.id,
            name: p.name,
            isMe: p.id === myId,
            rank: sorted.findIndex((x) => x.score === p.score) + 1,
            detail: winners.has(p.id) ? (winners.size > 1 ? 'เสมอ' : 'ชนะ') : undefined,
            value: `${p.score} แต้ม`,
          }))}
        />
      </div>
    </GameOverModal>
  );
}
