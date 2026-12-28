import { cn } from '../../../utils/cn';
import { SOLSTIS_LAND_ASPECT, SOLSTIS_SPIRIT_ASPECT, solstisImgOnError } from '../art';

type Props = {
  kind: 'land' | 'spirit';
  count: number;
  backUrl: string;
  label: string;
  className?: string;
  widthRem?: number;
};

/** Face-down pile — always shows the back art, never a front identity. */
export function SolstisPile({ kind, count, backUrl, label, className, widthRem = 2.8 }: Props) {
  const aspect = kind === 'land' ? SOLSTIS_LAND_ASPECT : SOLSTIS_SPIRIT_ASPECT;
  return (
    <div className={cn('flex flex-col items-center gap-1', className)}>
      <div
        className="relative overflow-hidden rounded-[0.2rem] border border-[var(--border-subtle)] shadow-sm"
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
        <span className="absolute inset-x-0 bottom-0 bg-black/45 px-1 py-0.5 text-center text-[0.65rem] text-white">
          {count}
        </span>
      </div>
      <span className="text-[0.65rem] text-[var(--text-muted)]">{label}</span>
    </div>
  );
}
