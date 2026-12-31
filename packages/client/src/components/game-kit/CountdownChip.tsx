import { useDeadlineCountdown } from '../../hooks/useDeadlineCountdown';
import { cn } from '../../utils/cn';
import './game-kit.css';

export type CountdownChipProps = {
  /** Server timestamp the countdown runs to. Renders nothing when null. */
  endsAtMs: number | null | undefined;
  /** Switches to the urgent look below this many ms. */
  urgentBelowMs?: number;
  className?: string;
};

/** The single visual for a deadline. Time logic lives in `useDeadlineCountdown`. */
export function CountdownChip({ endsAtMs, urgentBelowMs = 10_000, className }: CountdownChipProps) {
  const { label, remainMs } = useDeadlineCountdown(endsAtMs);
  if (label == null) return null;
  return (
    <span
      className={cn('gk-countdown', className)}
      role="timer"
      aria-label={`เหลือเวลา ${label}`}
      data-urgent={remainMs < urgentBelowMs}
    >
      {label}
    </span>
  );
}
