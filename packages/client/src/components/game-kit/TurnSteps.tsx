import { useEffect, useRef, type ReactNode } from 'react';
import { cn } from '../../utils/cn';
import './game-kit.css';

export type TurnStep = {
  id: string;
  /** Two or three words: "เดิน", "วางพรม". */
  label: ReactNode;
  /** Small counter shown as dots, e.g. moves left in this step. */
  pips?: { filled: number; total: number };
  /** What the dots mean, for screen readers: "เหลือ 2 ครั้ง". */
  pipsLabel?: string;
  /** Small picture after the label (a die face, a token). Decorative. */
  icon?: ReactNode;
};

export type TurnStepsProps = {
  /** The parts of one turn or round, in the order they are played. */
  steps: readonly TurnStep[];
  /** `id` of the step being played; none lit when null (e.g. game over). */
  current?: string | null;
  /** Hide the 1-2-3 badges, for a single announcement such as a setup phase. */
  numbered?: boolean;
  /** Accessible name of the list. */
  label?: string;
  className?: string;
};

/**
 * The parts of a turn, with the one being played lit up. Goes in `GameTopBar`'s `steps`.
 * Only worth showing when a turn has two or more parts; `TurnBanner` covers the rest.
 */
export function TurnSteps({
  steps,
  current = null,
  numbered = true,
  label = 'ลำดับในหนึ่งตา',
  className,
}: TurnStepsProps) {
  const listRef = useRef<HTMLOListElement>(null);

  // On a narrow screen the strip scrolls sideways: keep the lit step in view.
  useEffect(() => {
    const list = listRef.current;
    const lit = list?.querySelector<HTMLElement>('[aria-current="step"]');
    if (!list || !lit || list.scrollWidth <= list.clientWidth) return;
    const left = lit.offsetLeft - (list.clientWidth - lit.offsetWidth) / 2;
    list.scrollTo({ left, behavior: 'smooth' });
  }, [current]);

  if (steps.length === 0) return null;
  return (
    <ol ref={listRef} className={cn('gk-steps', className)} aria-label={label}>
      {steps.map((step, index) => {
        const on = step.id === current;
        return (
          <li
            key={step.id}
            className="gk-steps__step"
            data-on={on || undefined}
            aria-current={on ? 'step' : undefined}
          >
            {numbered ? <span className="gk-steps__n">{index + 1}</span> : null}
            <span className="gk-steps__label">{step.label}</span>
            {step.pips ? (
              <span className="gk-steps__pips" aria-hidden>
                {Array.from({ length: step.pips.total }, (_, pip) => (
                  <span key={pip} data-on={pip < step.pips!.filled || undefined} />
                ))}
              </span>
            ) : null}
            {step.pips && step.pipsLabel ? <span className="sr-only">{step.pipsLabel}</span> : null}
            {step.icon != null ? (
              <span className="gk-steps__icon" aria-hidden>
                {step.icon}
              </span>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
