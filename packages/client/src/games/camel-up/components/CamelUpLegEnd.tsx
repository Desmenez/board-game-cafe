import { useEffect, useMemo } from 'react';
import type { CamelUpLegScoringSummary, CamelUpPlayerView } from 'shared';
import { GameDialog } from '../../../components/game-kit';
import { Button } from '../../../components/ui';
import { fireCamelUpLegEndConfetti } from '../../../utils/winCelebration';
import { CAMEL_COLOR_LABEL } from '../lib/camelMeta';
import { Camel } from './CamelToken';
import { CamelUpPlayerTag } from './CamelUpPlayerTag';

type Props = {
  summary: CamelUpLegScoringSummary;
  players: CamelUpPlayerView['players'];
  myId: string;
  onContinue: () => void;
};

/** Leg payouts. Anyone may start the next leg. */
export function CamelUpLegEnd({ summary, players, myId, onContinue }: Props) {
  useEffect(() => {
    fireCamelUpLegEndConfetti();
  }, [summary.endedLeg]);

  const rows = useMemo(() => {
    const byId = new Map(players.map((player) => [player.id, player]));
    return summary.rows
      .map((row) => ({
        ...row,
        name: byId.get(row.playerId)?.name ?? '',
        ep: byId.get(row.playerId)?.ep ?? 0,
      }))
      .sort((a, b) => b.totalLegGain - a.totalLegGain || b.ep - a.ep);
  }, [players, summary.rows]);

  return (
    <GameDialog
      open
      onClose={() => undefined}
      dismissible={false}
      size="lg"
      className="cu-dialog"
      title={`จบ Leg ${summary.endedLeg}`}
      description={
        <span className="cu-leader">
          อูฐนำ
          <span className="cu-leader__camel">
            <Camel color={summary.winningColor} decorative />
          </span>
          {CAMEL_COLOR_LABEL[summary.winningColor]}
        </span>
      }
      actions={
        <Button variant="primary" onClick={onContinue}>
          เริ่ม Leg {summary.endedLeg + 1}
        </Button>
      }
    >
      <ul className="cu-rows">
        {rows.map((row) => {
          const bet =
            row.legBetColor !== undefined && row.legBetValue !== undefined
              ? { color: row.legBetColor, value: row.legBetValue }
              : null;
          return (
            <li key={row.playerId} className="cu-row" data-scored={row.totalLegGain > 0}>
              <CamelUpPlayerTag
                playerId={row.playerId}
                name={row.name}
                isMe={row.playerId === myId}
                note={
                  bet ? (
                    <span className="cu-row__bet">
                      <span className="cu-row__camel">
                        <Camel color={bet.color} decorative />
                      </span>
                      Leg bet {CAMEL_COLOR_LABEL[bet.color]} {bet.value}
                      {row.legFirstBonus > 0 ? ' · คนแรก +1' : ''}
                    </span>
                  ) : (
                    'ไม่ได้เดิมพัน'
                  )
                }
              />
              <span className="cu-row__gain">
                {row.totalLegGain > 0 ? `+${row.totalLegGain}` : '0'}
              </span>
              <span className="cu-row__total" aria-label={`รวม ${row.ep} EP`}>
                {row.ep} EP
              </span>
            </li>
          );
        })}
      </ul>
    </GameDialog>
  );
}
