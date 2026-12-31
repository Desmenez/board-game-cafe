import type { SplendorNobleView } from 'shared';
import { GameDialog } from '../../../components/game-kit';
import { SplendorNobleTile } from './SplendorNobleTile';

type Props = {
  nobles: SplendorNobleView[];
  optionIds: string[];
  onChoose: (nobleId: string) => void;
};

/** A forced choice: more than one noble can visit, the player takes one. */
export function SplendorNoblePick({ nobles, optionIds, onChoose }: Props) {
  const eligible = nobles.filter((n) => optionIds.includes(n.id));

  return (
    <GameDialog
      open
      onClose={() => {}}
      dismissible={false}
      title="เลือกโนเบิล 1 คน"
      description="โบนัสของคุณครบสำหรับโนเบิลมากกว่า 1 คน — แตะคนที่ต้องการรับ"
    >
      <div className="spl-noble-pick">
        {eligible.map((n) => (
          <SplendorNobleTile key={n.id} noble={n} onClick={() => onChoose(n.id)} />
        ))}
      </div>
    </GameDialog>
  );
}
