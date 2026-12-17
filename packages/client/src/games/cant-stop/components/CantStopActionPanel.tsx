import type { CantStopPairingOption, CantStopPlayerView } from 'shared';
import { Button } from '../../../components/ui';
import { cn } from '../../../utils/cn';

type Props = {
  view: CantStopPlayerView;
  isMyTurn: boolean;
  onRoll: () => void;
  onStop: () => void;
  onChoose: (optionId: string) => void;
  /** Hover / focus a pairing so the board can highlight its move columns. */
  onHighlightOption?: (option: CantStopPairingOption | null) => void;
};

function formatPairs(option: CantStopPairingOption): string {
  const [a, b] = option.pairs;
  return `(${a[0]}+${a[1]}=${option.sums[0]}) · (${b[0]}+${b[1]}=${option.sums[1]})`;
}

function formatMoves(option: CantStopPairingOption): string {
  if (option.moves.length === 2 && option.moves[0] === option.moves[1]) {
    return `เดิน ${option.moves[0]} สองขั้น`;
  }
  if (option.moves.length === 2) {
    return `เดิน ${option.moves[0]} และ ${option.moves[1]}`;
  }
  return `เดินเฉพาะ ${option.moves[0]}`;
}

export function CantStopActionPanel({
  view,
  isMyTurn,
  onRoll,
  onStop,
  onChoose,
  onHighlightOption,
}: Props) {
  if (view.phase === 'game_over') return null;

  if (!isMyTurn) {
    return (
      <p className="text-center text-sm text-ink-2">
        รอผู้เล่นคนอื่น{view.turnPhase === 'choose' ? 'เลือกคู่' : 'ทอย / หยุด'}
      </p>
    );
  }

  if (view.turnPhase === 'choose' && view.dice) {
    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-center gap-2">
          {view.dice.map((face, i) => (
            <span
              key={`die-${i}-${face}`}
              className="flex size-10 items-center justify-center rounded-lg border border-rule bg-paper-2 font-display text-xl font-bold text-ink shadow-sm"
            >
              {face}
            </span>
          ))}
        </div>
        <p className="text-center text-sm text-ink-2">เลือกคู่ผลรวมที่ถูกกฎหมาย</p>
        <ul className="space-y-2">
          {view.pairingOptions.map((option) => (
            <li key={option.id}>
              <button
                type="button"
                className={cn(
                  'w-full rounded-lg border border-rule bg-paper-2 px-3 py-2 text-left transition',
                  'hover:border-[var(--color-pear)] hover:bg-paper-3',
                  'focus-visible:border-[var(--color-pear)] focus-visible:outline-none',
                )}
                onClick={() => onChoose(option.id)}
                onMouseEnter={() => onHighlightOption?.(option)}
                onMouseLeave={() => onHighlightOption?.(null)}
                onFocus={() => onHighlightOption?.(option)}
                onBlur={() => onHighlightOption?.(null)}
              >
                <p className="font-semibold text-ink">{formatMoves(option)}</p>
                <p className="text-xs text-ink-3">{formatPairs(option)}</p>
              </button>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      <Button size="md" variant="primary" disabled={!view.canRoll} onClick={onRoll}>
        ทอยลูกเต๋า
      </Button>
      <Button size="md" variant="secondary" disabled={!view.canStop} onClick={onStop}>
        หยุด / เซฟ
      </Button>
    </div>
  );
}
