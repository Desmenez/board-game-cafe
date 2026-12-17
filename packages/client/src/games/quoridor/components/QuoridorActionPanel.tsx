import type { QuoridorWallOrientation } from 'shared';
import { Button } from '../../../components/ui';
import { cn } from '../../../utils/cn';

type Props = {
  isMyTurn: boolean;
  mode: 'move' | 'wall';
  wallOrientation: QuoridorWallOrientation;
  wallsLeft: number;
  onModeChange: (mode: 'move' | 'wall') => void;
  onToggleOrientation: () => void;
};

export function QuoridorActionPanel({
  isMyTurn,
  mode,
  wallOrientation,
  wallsLeft,
  onModeChange,
  onToggleOrientation,
}: Props) {
  if (!isMyTurn) {
    return <p className="text-center text-sm text-ink-2">รอผู้เล่นคนอื่นเดินหรือวางกำแพง</p>;
  }

  const wallDisabled = wallsLeft <= 0;

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button
          size="md"
          variant={mode === 'move' ? 'primary' : 'secondary'}
          onClick={() => onModeChange('move')}
        >
          เดินหมาก
        </Button>
        <Button
          size="md"
          variant={mode === 'wall' ? 'primary' : 'secondary'}
          disabled={wallDisabled}
          title={wallDisabled ? 'ไม่มีกำแพงเหลือแล้ว' : undefined}
          onClick={() => {
            if (!wallDisabled) onModeChange('wall');
          }}
        >
          วางกำแพง ({wallsLeft})
        </Button>
      </div>

      {mode === 'wall' && !wallDisabled ? (
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Button size="sm" variant="secondary" onClick={onToggleOrientation}>
            หมุนกำแพง: {wallOrientation === 'H' ? 'แนวนอน' : 'แนวตั้ง'}
          </Button>
          <p className="text-xs text-ink-3">แตะร่องเพื่อวาง · คลิกขวา / กด R สลับแนว</p>
        </div>
      ) : null}

      <p className={cn('text-center text-sm', mode === 'move' ? 'text-ink-2' : 'text-ink-2')}>
        {mode === 'move'
          ? 'คลิกช่องที่ไฮไลต์เพื่อเดิน (รวมกระโดด)'
          : wallDisabled
            ? 'ไม่มีกำแพงเหลือ — เดินหมากอย่างเดียว'
            : 'เลื่อนเมาส์บนร่องเพื่อดูตัวอย่าง (เขียว = วางได้ / แดง = วางไม่ได้)'}
      </p>
    </div>
  );
}
