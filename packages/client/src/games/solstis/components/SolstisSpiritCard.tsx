import { SOLSTIS_SPIRIT_ASPECT, type SolstisSpiritId } from 'shared';
import { cn } from '../../../utils/cn';
import {
  solstisImgOnError,
  solstisSpiritEffect,
  solstisSpiritLabel,
  solstisSpiritUrl,
} from '../art';

type Props = {
  spiritId: SolstisSpiritId;
  selected?: boolean;
  showEffect?: boolean;
  onClick?: () => void;
  className?: string;
  widthRem?: number;
};

export function SolstisSpiritCard({
  spiritId,
  selected,
  showEffect,
  onClick,
  className,
  widthRem = 4.5,
}: Props) {
  const url = solstisSpiritUrl(spiritId);
  return (
    <button
      type="button"
      disabled={!onClick}
      onClick={onClick}
      className={cn(
        'overflow-hidden rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-left transition',
        selected && 'ring-2 ring-amber-400',
        onClick ? 'cursor-pointer hover:brightness-110' : 'cursor-default',
        className,
      )}
      style={{ width: `${widthRem}rem` }}
      aria-label={solstisSpiritLabel(spiritId)}
    >
      <div className="relative w-full" style={{ aspectRatio: String(SOLSTIS_SPIRIT_ASPECT) }}>
        <div className="absolute inset-0 flex items-center justify-center bg-[color-mix(in_srgb,var(--bg-elevated)_80%,#3d4a3a)] px-1 text-center text-[0.65rem]">
          {solstisSpiritLabel(spiritId)}
        </div>
        {url ? (
          <img
            src={url}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
            onError={solstisImgOnError}
            draggable={false}
          />
        ) : null}
      </div>
      {showEffect ? (
        <div className="space-y-0.5 p-1.5">
          <div className="text-xs font-medium">{solstisSpiritLabel(spiritId)}</div>
          <div className="text-[0.65rem] leading-snug text-[var(--text-muted)]">
            {solstisSpiritEffect(spiritId)}
          </div>
        </div>
      ) : null}
    </button>
  );
}
