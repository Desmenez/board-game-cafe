import type { MarrakechColor, MarrakechScoreEntry } from 'shared';
import { Standings } from '../../../components/game-kit';
import { imageMap } from '../../../imageMap';

type Props = {
  titleId: string;
  iWon: boolean;
  reason: string | null | undefined;
  scores: MarrakechScoreEntry[];
  winners: ReadonlySet<string>;
  myId: string;
  /** Rug colors per player (for swatches in the breakdown). */
  colorsByPlayerId?: Readonly<Record<string, readonly MarrakechColor[]>>;
};

export function MarrakechGameOverBody({
  titleId,
  iWon,
  reason,
  scores,
  winners,
  myId,
  colorsByPlayerId,
}: Props) {
  return (
    <div className="mk-end">
      <h2 id={titleId} className="mk-end__title">
        {iWon ? 'คุณชนะ!' : 'เกมจบ'}
      </h2>
      {reason ? <p className="mk-end__reason">{reason}</p> : null}
      {scores.length > 0 ? (
        <Standings
          ariaLabel="คะแนนสุดท้าย"
          rows={scores.map((s, i) => ({
            id: s.playerId,
            playerId: s.playerId,
            name: s.name,
            rank: winners.has(s.playerId) ? 1 : i + 1,
            isMe: s.playerId === myId,
            value: s.total,
            detail: (
              <span className="mk-end__detail">
                <img src={imageMap.marrakech.coin5} alt="" className="mk-end__coin" />
                {s.dirhams} Dirham
                <span aria-hidden>+</span>
                {(colorsByPlayerId?.[s.playerId] ?? []).map((c) => (
                  <img key={c} src={imageMap.marrakech.rugs[c]} alt="" className="mk-swatch" />
                ))}
                พรม {s.visibleSquares} ช่อง
              </span>
            ),
          }))}
        />
      ) : null}
    </div>
  );
}
