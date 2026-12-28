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
 * Face-up question: blank light-green front + HTML Thai text in the upper half
 * (above the gear divider). Choice number is a separate UI control, not on-card.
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

  return (
    <button
      type="button"
      disabled={disabled || !onClick}
      onClick={onClick}
      className={cn(
        'btc-question-card relative shrink-0 overflow-hidden rounded-lg border text-left transition',
        'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]',
        selected ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]/50' : 'border-[#7a9a5a]/70',
        disabled ? 'opacity-60' : onClick ? 'hover:-translate-y-0.5 hover:shadow-md' : '',
        className,
      )}
      style={{
        width: compact ? '7.5rem' : `${layout.questionCardWidth}%`,
        minWidth: compact ? '7rem' : '8.5rem',
        maxWidth: compact ? '9rem' : '14rem',
        aspectRatio: BREAK_THE_CODE_QUESTION_CARD_ASPECT,
        backgroundColor: '#E7F0D4',
      }}
      aria-label={`คำถาม ${questionId}${choice != null ? ` เลข ${choice}` : ''}`}
    >
      <img
        src={btcQuestionFrontUrl()}
        alt=""
        className="absolute inset-0 h-full w-full object-cover"
        draggable={false}
        aria-hidden
        onError={(e) => btcImgOnError(e, BTC_QUESTION_BLANK_DATA_URL)}
      />
      {/* Upper half only — keep clear of the gear divider near the bottom. */}
      <div
        className="absolute inset-x-0 top-0 flex items-start justify-center"
        style={{
          height: `${layout.questionTextHeightPct}%`,
          paddingTop: `${layout.questionTextPad}%`,
          paddingLeft: `${layout.questionTextPad}%`,
          paddingRight: `${layout.questionTextPad}%`,
        }}
      >
        <p
          className={cn(
            'm-0 text-center font-bold leading-[1.15]',
            compact ? 'text-[0.58rem] sm:text-[0.62rem]' : 'text-[0.7rem] sm:text-[0.78rem]',
          )}
          style={{
            color: '#1C6E30',
            maxWidth: `${layout.questionTextMaxWidthPct}%`,
            fontSize: compact ? undefined : `clamp(0.65rem, ${layout.questionFontVw}vw, 0.95rem)`,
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
