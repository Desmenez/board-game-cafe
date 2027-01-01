import type { Flip7Action, Flip7PendingActionView, Flip7PublicPlayer } from 'shared';
import { GameDialog } from '../../../components/game-kit';
import { Button, GameCardImage } from '../../../components/ui';
import { cardImage, cardLabel } from '../lib/flip7Ui';

type BustScPending = Extract<Flip7PendingActionView, { mode: 'bust_second_chance' }>;

type Props = {
  pending: BustScPending;
  players: Flip7PublicPlayer[];
  myId: string;
  canAct: boolean;
  sendAction: (action: Flip7Action) => void;
};

export function Flip7BustSecondChanceModal({ pending, players, myId, canAct, sendAction }: Props) {
  const scName = players.find((p) => p.id === pending.playerId)?.name ?? pending.playerId;
  const mine = pending.playerId === myId && canAct;
  const dup =
    pending.duplicateCard.kind === 'number' ? ` จั่วเลข ${pending.duplicateCard.value} ซ้ำ` : '';

  return (
    <GameDialog
      open
      onClose={() => {}}
      dismissible={false}
      title="เลขซ้ำ"
      description={
        <>
          <strong>{scName}</strong>
          {dup} —{' '}
          {mine
            ? 'คุณมี Second Chance — เลือกใช้เพื่อทิ้งเลขนี้และการ์ด Second Chance หรือยอม Bust'
            : 'รอผู้เล่นตัดสินใจ…'}
        </>
      }
      actions={
        mine ? (
          <Button
            type="button"
            size="lg"
            onClick={() =>
              sendAction({ type: 'resolve_bust_second_chance', useSecondChance: true })
            }
          >
            ใช้ Second Chance
          </Button>
        ) : undefined
      }
    >
      <div className="f7-dup">
        <GameCardImage
          src={cardImage(pending.duplicateCard)}
          alt={cardLabel(pending.duplicateCard)}
          width={120}
          aspectRatio={469 / 768}
          showZoom={false}
        />
      </div>
    </GameDialog>
  );
}
