import type { CodenamesPlayerView } from 'shared';
import { cnTeamName } from '../art';

/** The clue in play (or who is thinking of one) plus the last thing that happened. */
export function CodenamesClue({ view }: { view: CodenamesPlayerView }) {
  const clue = view.turnStage === 'guess' ? view.currentClue : undefined;
  const pictures = view.boardVariant === 'pictures';
  const giver = clue
    ? (view.players.find((player) => player.id === clue.byPlayerId)?.name ?? '')
    : '';
  const cap = view.guessesUsedThisTurn + view.guessesRemainingThisTurn;

  return (
    <div className="cn-clue" data-team={clue?.team ?? view.turnTeam}>
      {clue ? (
        <>
          <div className="cn-clue__main">
            <span className="cn-clue__label">
              คำใบ้{cnTeamName(clue.team)}
              {giver ? ` · จาก ${giver}` : ''}
            </span>
            <span className="cn-clue__word">
              {clue.clueWord}
              <span
                className="cn-clue__count"
                aria-label={`เกี่ยวข้อง ${clue.clueCount} ${pictures ? 'รูป' : 'คำ'}`}
              >
                {clue.clueCount}
              </span>
            </span>
          </div>
          <div className="cn-clue__guesses">
            <span className="cn-clue__label">เดาได้อีก</span>
            <span className="cn-clue__left">
              {view.guessesRemainingThisTurn}
              <small>/{cap}</small>
            </span>
          </div>
        </>
      ) : (
        <div className="cn-clue__main">
          <span className="cn-clue__label">เทิร์น{cnTeamName(view.turnTeam)}</span>
          <span className="cn-clue__wait">
            {view.phase === 'game_over'
              ? 'เกมจบแล้ว'
              : view.canAct
                ? 'คุณกำลังให้คำใบ้'
                : 'หัวหน้าทีมกำลังคิดคำใบ้…'}
          </span>
        </div>
      )}
      {view.lastEvent ? (
        <p className="cn-clue__event" role="status">
          {view.lastEvent}
        </p>
      ) : null}
    </div>
  );
}
