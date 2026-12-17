import type { ReactNode } from 'react';
import {
  CANT_STOP_COLOR_HEX,
  CANT_STOP_COLOR_LABEL,
  cantStopFormatMoves,
  cantStopFormatPairSums,
  type CantStopPairingOption,
  type CantStopPlayerView,
} from 'shared';
import { Button } from '../../../components/ui';
import { cn } from '../../../utils/cn';

type Props = {
  view: CantStopPlayerView;
  isMyTurn: boolean;
  myId: string;
  onRoll: () => void;
  onStop: () => void;
  onChoose: (optionId: string) => void;
  /** Hover / focus a pairing so the board can highlight its move columns. */
  onHighlightOption?: (option: CantStopPairingOption | null) => void;
  className?: string;
  /** Compact sticky dock under the board on mobile. */
  variant?: 'panel' | 'dock';
};

function formatPairs(option: CantStopPairingOption): string {
  const [a, b] = option.pairs;
  return `(${a[0]}+${a[1]}=${option.sums[0]}) · (${b[0]}+${b[1]}=${option.sums[1]})`;
}

function PairingList({
  options,
  interactive,
  onChoose,
  onHighlightOption,
  compact,
}: {
  options: CantStopPairingOption[];
  interactive: boolean;
  onChoose?: (optionId: string) => void;
  onHighlightOption?: (option: CantStopPairingOption | null) => void;
  compact?: boolean;
}) {
  if (options.length === 0) return null;
  return (
    <ul className={cn('space-y-2', compact && 'max-h-36 overflow-y-auto pr-0.5')}>
      {options.map((option) => {
        const body = (
          <>
            <p className="font-semibold text-ink">
              {cantStopFormatPairSums(option.sums)} → {cantStopFormatMoves(option.moves)}
            </p>
            <p className="text-xs text-ink-3">{formatPairs(option)}</p>
          </>
        );
        if (!interactive) {
          return (
            <li
              key={option.id}
              className="w-full rounded-lg border border-rule/70 bg-paper-2/70 px-3 py-2 text-left opacity-90"
            >
              {body}
            </li>
          );
        }
        return (
          <li key={option.id}>
            <button
              type="button"
              className={cn(
                'w-full rounded-lg border border-rule bg-paper-2 px-3 py-2 text-left transition',
                'hover:border-[var(--color-pear)] hover:bg-paper-3',
                'focus-visible:border-[var(--color-pear)] focus-visible:outline-none',
              )}
              onClick={() => onChoose?.(option.id)}
              onMouseEnter={() => onHighlightOption?.(option)}
              onMouseLeave={() => onHighlightOption?.(null)}
              onFocus={() => onHighlightOption?.(option)}
              onBlur={() => onHighlightOption?.(null)}
            >
              {body}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function DiceFaces({ dice }: { dice: [number, number, number, number] }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {dice.map((face, i) => (
        <span
          key={`die-${i}-${face}`}
          className="flex size-9 items-center justify-center rounded-lg border border-rule bg-paper-2 font-display text-lg font-bold text-ink shadow-sm sm:size-10 sm:text-xl"
        >
          {face}
        </span>
      ))}
    </div>
  );
}

function ColorFooter({ view, myId }: { view: CantStopPlayerView; myId: string }) {
  const me = view.players.find((player) => player.id === myId);
  if (!me) return null;
  return (
    <p className="flex flex-wrap items-center gap-2 text-xs text-ink-3">
      <span
        className="inline-block size-2.5 rounded-full border border-black/30"
        style={{ background: CANT_STOP_COLOR_HEX[me.color] }}
        aria-hidden
      />
      สีของคุณ: {CANT_STOP_COLOR_LABEL[me.color]} · เคลม {me.claimCount}/3 · ตัววิ่งขาว =
      ความคืบหน้าเทิร์นนี้
    </p>
  );
}

export function CantStopActionPanel({
  view,
  isMyTurn,
  myId,
  onRoll,
  onStop,
  onChoose,
  onHighlightOption,
  className,
  variant = 'panel',
}: Props) {
  if (view.phase === 'game_over') return null;

  const compact = variant === 'dock';

  let body: ReactNode;
  if (view.turnPhase === 'choose' && view.dice) {
    body = (
      <div className="space-y-2.5">
        <DiceFaces dice={view.dice} />
        <p className="text-sm text-ink-2">
          {isMyTurn ? 'เลือกคู่ผลรวมที่ถูกกฎหมาย' : 'รอผู้เล่นคนอื่นเลือกคู่ — ตัวเลือกด้านล่าง'}
        </p>
        <PairingList
          options={view.pairingOptions}
          interactive={isMyTurn}
          onChoose={onChoose}
          onHighlightOption={onHighlightOption}
          compact={compact}
        />
      </div>
    );
  } else if (!isMyTurn) {
    body = (
      <p className="text-sm text-ink-2">
        รอผู้เล่นคนอื่น{view.turnPhase === 'decide' ? 'ทอยต่อหรือหยุด' : 'ทอยลูกเต๋า'}
      </p>
    );
  } else {
    body = (
      <div className="flex flex-wrap items-center gap-2">
        <Button size="md" variant="primary" disabled={!view.canRoll} onClick={onRoll}>
          ทอยลูกเต๋า
        </Button>
        <Button size="md" variant="secondary" disabled={!view.canStop} onClick={onStop}>
          หยุด / เซฟ
        </Button>
      </div>
    );
  }

  return (
    <div className={cn('space-y-2', className)}>
      {body}
      <ColorFooter view={view} myId={myId} />
    </div>
  );
}
