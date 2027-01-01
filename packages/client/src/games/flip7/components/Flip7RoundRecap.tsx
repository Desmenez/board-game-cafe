import type { Flip7LastRoundSummary, Flip7PlayerView } from 'shared';
import { GameDialog, Standings } from '../../../components/game-kit';
import { Button } from '../../../components/ui';
import { flip7RecapStatusPill } from '../lib/flip7Ui';

type Props = {
  recap: Flip7LastRoundSummary;
  phase: Flip7PlayerView['phase'];
  myId: string;
  onClose: () => void;
};

export function Flip7RoundRecap({ recap, phase, myId, onClose }: Props) {
  return (
    <GameDialog
      open
      onClose={onClose}
      className="f7-recap"
      title={`จบรอบที่ ${recap.endedRoundNo}`}
      description={
        phase === 'playing' && recap.nextDealerName
          ? `สรุปแต้มที่ได้ในรอบนี้ · Dealer รอบหน้า ${recap.nextDealerName}`
          : 'สรุปแต้มที่ได้ในรอบนี้'
      }
      actions={
        <Button type="button" variant="secondary" onClick={onClose}>
          ปิด
        </Button>
      }
    >
      <Standings
        ariaLabel="แต้มรอบนี้"
        rows={recap.rows.map((r, i) => {
          const st = flip7RecapStatusPill(r);
          return {
            id: r.id,
            playerId: r.id,
            name: r.name,
            isMe: r.id === myId,
            rank: i + 1,
            value: (
              <span className="f7-points">
                <span className="f7-pill" data-mod={st.mod}>
                  {st.label}
                </span>
                +{r.roundPoints}
              </span>
            ),
          };
        })}
      />
    </GameDialog>
  );
}
