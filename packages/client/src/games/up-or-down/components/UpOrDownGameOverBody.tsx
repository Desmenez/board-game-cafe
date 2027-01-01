import type { UpOrDownPlayerView } from 'shared';
import { Standings } from '../../../components/game-kit';
import { directionLabelTh } from '../art';

type Props = {
  view: UpOrDownPlayerView;
  myId: string;
  /** Must match the `titleId` given to `GameOverModal`. */
  titleId?: string;
};

export function UpOrDownGameOverBody({ view, myId, titleId = 'uod-game-over' }: Props) {
  const winners = new Set(view.result?.winners ?? []);
  const scores = [...(view.finalScores ?? [])].sort((a, b) => b.total - a.total);
  const iWon = winners.has(myId);
  const tied = winners.size > 1;

  return (
    <div className="uod-over">
      <h2 id={titleId} className="uod-over__title">
        {iWon ? (tied ? 'เสมอ — คุณได้ที่หนึ่งร่วม' : 'ยินดีด้วย — คุณชนะ!') : 'เกมจบแล้ว'}
      </h2>
      {view.result?.reason ? <p className="uod-over__reason">{view.result.reason}</p> : null}
      <Standings
        ariaLabel="ผลการแข่งขัน"
        rows={scores.map((score) => ({
          id: score.playerId,
          playerId: score.playerId,
          name: score.name,
          isMe: score.playerId === myId,
          rank: winners.has(score.playerId) ? 1 : undefined,
          value: `${score.total} แต้ม`,
          detail: (
            <span className="uod-over__detail">
              {score.columns.map((column, index) => (
                <span key={index}>
                  คอลัมน์ {index + 1} ({directionLabelTh(column.direction)}): {column.cardCount} ×
                  สี {column.topColorCount} = {column.score}
                </span>
              ))}
              <span>
                กองทิ้ง: {score.discardCount} ใบ = +{score.discardScore}
              </span>
            </span>
          ),
        }))}
      />
    </div>
  );
}
