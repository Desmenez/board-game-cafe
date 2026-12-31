import type { SplendorFinalScoreRow } from 'shared';
import { Standings } from '../../../components/game-kit';

type Props = {
  titleId: string;
  iWon: boolean;
  reason: string;
  rows: SplendorFinalScoreRow[];
  myId: string;
};

export function SplendorGameOverBody({ titleId, iWon, reason, rows, myId }: Props) {
  return (
    <div className="spl-end">
      <h2 id={titleId} className="spl-end__title">
        {iWon ? 'คุณชนะ!' : 'เกมจบ'}
      </h2>
      <p className="spl-end__reason">{reason}</p>
      {rows.length > 0 ? (
        <Standings
          ariaLabel="คะแนนสุดท้าย"
          rows={rows.map((row) => ({
            id: row.playerId,
            playerId: row.playerId,
            name: row.playerName,
            rank: row.place,
            isMe: row.playerId === myId,
            value: row.total,
            detail: `การ์ด +${row.cardPrestige} (${row.purchasedCount} ใบ) · โนเบิล +${row.noblePrestige} (${row.nobleCount} คน)`,
          }))}
        />
      ) : null}
    </div>
  );
}
