import { cn } from '../../../utils/cn';
import { SOLSTIS_LAND_ASPECT, SOLSTIS_SPIRIT_ASPECT, solstisImgOnError } from '../art';

type Props = {
  kind: 'land' | 'spirit' | 'rainbow';
  count: number;
  backUrl: string;
  label: string;
  className?: string;
  widthRem?: number;
};

/** Face-down pile — always shows the back art (or shared rainbow), never a front identity. */
export function SolstisPile({ kind, count, backUrl, label, className, widthRem = 5.5 }: Props) {
  const aspect = kind === 'spirit' ? SOLSTIS_SPIRIT_ASPECT : SOLSTIS_LAND_ASPECT;
  return (
    <div className={cn('flex shrink-0 flex-col items-center gap-1', className)}>
      <div
        className="relative overflow-hidden rounded-md border border-[var(--border-subtle)] shadow-sm"
        style={{ width: `${widthRem}rem`, aspectRatio: String(aspect) }}
        aria-label={`${label} ${count} แผ่น`}
      >
        <div className="absolute inset-0 bg-[var(--bg-elevated)]" />
        {backUrl ? (
          <img
            src={backUrl}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
            onError={solstisImgOnError}
            draggable={false}
          />
        ) : null}
        <span className="absolute inset-x-0 bottom-0 bg-black/55 px-1 py-0.5 text-center text-xs font-semibold tabular-nums text-white sm:px-1.5 sm:py-1 sm:text-sm">
          {count}
        </span>
      </div>
      <span
        className="text-center text-[0.65rem] leading-snug text-[var(--text-muted)] sm:text-xs"
        style={{ maxWidth: `${widthRem}rem` }}
      >
        {label}
      </span>
    </div>
  );
}
