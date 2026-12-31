import { GameDialog } from '../../../components/game-kit';
import { Button } from '../../../components/ui';
import { SplendorCardFace } from './SplendorCardFace';

type Props = {
  level: 1 | 2 | 3;
  deckCount: number;
  canReserve: boolean;
  onReserve: () => void;
  onClose: () => void;
};

export function SplendorDeckModal({ level, deckCount, canReserve, onReserve, onClose }: Props) {
  return (
    <GameDialog
      open
      onClose={onClose}
      title={`กองการ์ดระดับ ${level}`}
      description={`คงเหลือ ${deckCount} ใบ · การ์ดบนสุดยังไม่เปิด`}
      className="spl-card-dialog"
      actions={
        <>
          <Button variant="secondary" size="lg" onClick={onClose}>
            ยกเลิก
          </Button>
          <Button size="lg" disabled={!canReserve} onClick={onReserve}>
            จองใบบนสุด
          </Button>
        </>
      }
    >
      <div className="spl-card-dialog__body spl-card-dialog__body--center">
        <SplendorCardFace level={level} faceDown size="dialog" />
      </div>
    </GameDialog>
  );
}
