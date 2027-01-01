import type { InsiderPlayerView } from 'shared';
import { Standings } from '../../../components/game-kit';
import { GameOverModal } from '../../../components/game-shell';
import { ROLE_REVEAL_META } from '../lib/roleMeta';

type Props = {
  gameState: InsiderPlayerView;
  myId: string;
  onLeave: () => void;
  onRestart?: () => void;
};

export function InsiderGameOver({ gameState, myId, onLeave, onRestart }: Props) {
  const gr = gameState.gameResult!;
  const reveal = gameState.gameOverReveal!;
  const winners = new Set(gr.winners);
  const noWinners = winners.size === 0;
  const insiderWon = !noWinners && winners.size === 1 && winners.has(reveal.insiderId);
  const iWon = winners.has(myId);

  const title = noWinners ? 'เกมจบ' : insiderWon ? 'Insider ชนะ!' : 'Master & Common ชนะ!';
  const nameOf = (id: string | undefined) =>
    gameState.players.find((p) => p.id === id)?.name ?? '—';

  const rows = [...gameState.players]
    .sort((a, b) => Number(winners.has(b.id)) - Number(winners.has(a.id)))
    .map((p) => {
      const role = reveal.roles[p.id] ?? 'common';
      const vote = gameState.finalVotes[p.id];
      return {
        id: p.id,
        playerId: p.id,
        name: p.name,
        isMe: p.id === myId,
        rank: winners.has(p.id) ? 1 : 2,
        value: (
          <span className="ins-role-pill" data-role={role}>
            {ROLE_REVEAL_META[role].title}
          </span>
        ),
        detail: vote != null ? `โหวต ${nameOf(vote)}` : undefined,
      };
    });

  return (
    <GameOverModal
      titleId="insider-game-over-title"
      gameId="insider"
      onLeave={onLeave}
      onRestart={onRestart}
      tone={noWinners ? 'default' : iWon ? 'win' : 'lose'}
    >
      <div className="ins-end">
        <p className="ins-end__kicker">{noWinners ? 'ไม่มีผู้ชนะ' : iWon ? 'คุณชนะ' : 'คุณแพ้'}</p>
        <h2 id="insider-game-over-title" className="ins-end__title">
          {title}
        </h2>
        <p className="ins-end__reason">{gr.reason}</p>
        <div className="ins-end__secret">
          <span className="ins-label">คำลับ · หมวด {reveal.categoryLabel}</span>
          <span className="ins-end__word" lang="th">
            {reveal.secretWord}
          </span>
        </div>
        <Standings ariaLabel="เปิดเผยบทบาททั้งหมด" rows={rows} />
      </div>
    </GameOverModal>
  );
}
