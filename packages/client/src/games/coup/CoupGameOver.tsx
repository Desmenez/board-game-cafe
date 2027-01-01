import type { CoupPlayerView } from 'shared';
import { Standings } from '../../components/game-kit';
import { GameOverModal } from '../../components/game-shell';

type Props = {
  view: CoupPlayerView;
  myId: string;
  onLeave: () => void;
  onRestart?: () => void;
};

export function CoupGameOver({ view, myId, onLeave, onRestart }: Props) {
  const result = view.result;
  const winners = new Set(result?.winners ?? []);
  const iWon = winners.has(myId);
  const winner = view.players.find((p) => winners.has(p.id));
  const sorted = [...view.players].sort((a, b) => {
    if (winners.has(a.id) !== winners.has(b.id)) return winners.has(a.id) ? -1 : 1;
    if (a.alive !== b.alive) return a.alive ? -1 : 1;
    return b.coins - a.coins;
  });

  return (
    <GameOverModal
      titleId="coup-game-over-title"
      gameId="coup"
      onLeave={onLeave}
      onRestart={onRestart}
      tone={iWon ? 'win' : 'lose'}
    >
      <div className="coup-over">
        <h2 id="coup-game-over-title" className="coup-over__title">
          {iWon ? 'คุณชนะ' : `${winner?.name ?? '—'} ชนะเกม`}
        </h2>
        <p className="coup-over__reason">{result?.reason ?? 'เหลือผู้เล่นคนเดียว'}</p>
        <Standings
          ariaLabel="ผลการแข่งขัน"
          rows={sorted.map((p, i) => ({
            id: p.id,
            playerId: p.id,
            name: p.name,
            isMe: p.id === myId,
            rank: winners.has(p.id) ? 1 : i + 1,
            detail: p.alive ? `เหรียญ ${p.coins}` : 'ตกรอบ',
            value: p.alive ? `${p.coins}` : '—',
          }))}
        />
      </div>
    </GameOverModal>
  );
}
