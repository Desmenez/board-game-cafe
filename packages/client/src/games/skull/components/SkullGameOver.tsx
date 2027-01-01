import { SKULL_WINS_TO_VICTORY, type SkullPlayerView } from 'shared';
import { Standings } from '../../../components/game-kit';
import { GameOverModal } from '../../../components/game-shell';

type Props = {
  view: SkullPlayerView;
  myId: string;
  onLeave: () => void;
  onRestart?: () => void;
};

export function SkullGameOver({ view, myId, onLeave, onRestart }: Props) {
  const winners = new Set(view.result?.winners ?? []);
  const iWon = winners.has(myId);
  /* Winner, then those still in, then the eliminated; ties share a place. */
  const tier = (s: SkullPlayerView['seats'][number]) =>
    winners.has(s.id) ? 0 : (s.eliminated ? 3 : 1) + (1 - s.wins);
  const ranked = [...view.seats].sort((a, b) => tier(a) - tier(b));
  const winnerNames = ranked.filter((s) => winners.has(s.id)).map((s) => s.name);

  return (
    <GameOverModal
      titleId="skull-game-over-title"
      gameId="skull"
      onLeave={onLeave}
      onRestart={onRestart}
      tone={iWon ? 'win' : 'lose'}
    >
      <div className="skull-over">
        <p className="skull-over__kicker">{iWon ? 'ยินดีด้วย — คุณชนะ!' : 'สรุปผล'}</p>
        <h2 id="skull-game-over-title" className="skull-over__title">
          {winnerNames.length > 0 ? `${winnerNames.join(' · ')} ชนะ` : 'เกมจบแล้ว'}
        </h2>
        {view.result?.reason ? <p className="skull-over__reason">{view.result.reason}</p> : null}
        <Standings
          ariaLabel="อันดับสุดท้าย"
          rows={ranked.map((s) => ({
            id: s.id,
            playerId: s.id,
            name: s.name,
            isMe: s.id === myId,
            rank: ranked.findIndex((x) => tier(x) === tier(s)) + 1,
            detail: s.eliminated ? 'คัดออก' : undefined,
            value: winners.has(s.id) ? 'ชนะ' : `${s.wins}/${SKULL_WINS_TO_VICTORY} ชัย`,
          }))}
        />
      </div>
    </GameOverModal>
  );
}
