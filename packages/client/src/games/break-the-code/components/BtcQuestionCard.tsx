import { BREAK_THE_CODE_QUESTION_CARD_ASPECT, btcQuestionById } from 'shared';
import { cn } from '../../../utils/cn';
import { btcImgOnError, btcQuestionFrontUrl } from '../art';
import { BTC_QUESTION_BLANK_DATA_URL } from '../placeholders';
import type { BreakTheCodeBoardLayout } from '../boardLayout';

type Props = {
  questionId: number;
  layout: BreakTheCodeBoardLayout;
  selected?: boolean;
  disabled?: boolean;
  choice?: number;
  onClick?: () => void;
  className?: string;
  compact?: boolean;
};

/**
 * Face-up question: blank light-green front + HTML Thai text in the upper zone
 * (clipped above the gear divider ~75% down the card).
 */
export function BtcQuestionCard({
  questionId,
  layout,
  selected,
  disabled,
  choice,
  onClick,
  className,
  compact,
}: Props) {
  const def = btcQuestionById(questionId);
  const text = def?.textTh ?? `คำถาม #${questionId}`;
  const interactive = Boolean(onClick) && !disabled;
  // Keep text in the upper half (gear ≈75%); never let the zone reach the divider.
  const textHeight = Math.min(layout.questionTextHeightPct, 55);

  return (
    <button
      type="button"
      // Avoid native :disabled opacity — text must stay readable off-turn.
      disabled={false}
      onClick={interactive ? onClick : undefined}
      className={cn(
        'btc-question-card relative min-w-0 w-full overflow-hidden rounded-lg border text-left transition',
        '[container-type:inline-size] max-w-[22rem] justify-self-center',
        compact && '!w-[7.5rem] max-w-[9rem]',
        'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]',
        'disabled:opacity-100',
        selected ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]/50' : 'border-[#7a9a5a]/70',
        interactive ? 'hover:-translate-y-0.5 hover:shadow-md cursor-pointer' : 'cursor-default',
        className,
      )}
      style={{
        aspectRatio: BREAK_THE_CODE_QUESTION_CARD_ASPECT,
        backgroundColor: '#E7F0D4',
      }}
      aria-label={`คำถาม ${questionId}${choice != null ? ` เลข ${choice}` : ''}`}
      aria-disabled={!interactive}
    >
      <img
        src={btcQuestionFrontUrl()}
        alt=""
        className="absolute inset-0 h-full w-full object-cover"
        draggable={false}
        aria-hidden
        onError={(e) => btcImgOnError(e, BTC_QUESTION_BLANK_DATA_URL)}
      />
      {/* Vertically center text in the upper half; clip well above the gear (~75%+). */}
      <div
        className="absolute inset-x-0 top-0 flex items-center justify-center overflow-hidden"
        style={{
          height: `${textHeight}%`,
          paddingTop: `${Math.max(2, layout.questionTextPad - 1)}%`,
          paddingBottom: `${Math.max(2, layout.questionTextPad - 1)}%`,
          paddingLeft: `${Math.max(3, layout.questionTextPad - 1)}%`,
          paddingRight: `${Math.max(3, layout.questionTextPad - 1)}%`,
        }}
      >
        <p
          className={cn(
            'm-0 max-h-full text-center font-bold leading-[1.25] whitespace-pre-line text-pretty',
            compact && 'text-[0.62rem] sm:text-[0.68rem]',
          )}
          style={{
            color: '#1C6E30',
            maxWidth: `${layout.questionTextMaxWidthPct}%`,
            fontSize: compact ? undefined : `clamp(0.9rem, ${layout.questionFontCqi}cqi, 1.28rem)`,
          }}
        >
          {text}
        </p>
      </div>
      {choice != null ? (
        <span className="absolute bottom-1 right-1 rounded bg-[#1C6E30]/90 px-1.5 py-0.5 text-[0.6rem] font-semibold text-white">
          {choice}
        </span>
      ) : null}
    </button>
  );
}
