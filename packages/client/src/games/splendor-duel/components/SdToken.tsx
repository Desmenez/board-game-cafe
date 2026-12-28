import { useState } from 'react';
import type { SdTokenColor } from 'shared';
import { cn } from '../../../utils/cn';
import { SD_TOKEN_CHIP_CLASS, sdTokenImageUrl, sdTokenLabel } from '../art';

type Props = {
  color: SdTokenColor;
  sizeRem?: number;
  /** Fill parent box (board cells) instead of fixed rem size. */
  fill?: boolean;
  count?: number;
  className?: string;
  title?: string;
};

export function SdToken({ color, sizeRem = 2, fill = false, count, className, title }: Props) {
  const url = sdTokenImageUrl(color);
  const [artFailed, setArtFailed] = useState(false);
  const showArt = Boolean(url) && !artFailed;
  const label = title ?? sdTokenLabel(color);

  return (
    <span
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center rounded-full font-bold shadow-sm',
        fill && 'h-full w-full',
        !showArt && SD_TOKEN_CHIP_CLASS[color],
        className,
      )}
      style={
        fill
          ? { fontSize: '0.55em' }
          : { width: `${sizeRem}rem`, height: `${sizeRem}rem`, fontSize: `${sizeRem * 0.42}rem` }
      }
      title={label}
      aria-label={count != null ? `${label} ${count}` : label}
    >
      {showArt ? (
        <img
          src={url}
          alt=""
          className="h-full w-full rounded-full object-cover"
          onError={() => setArtFailed(true)}
          draggable={false}
        />
      ) : color === 'pearl' ? (
        <svg viewBox="0 0 24 24" className="h-[70%] w-[70%]" aria-hidden>
          <circle cx="12" cy="12" r="9" fill="currentColor" opacity="0.35" />
          <ellipse cx="10" cy="9" rx="3" ry="2" fill="white" opacity="0.5" />
        </svg>
      ) : color === 'gold' ? (
        <span className="font-black">G</span>
      ) : (
        <span className="sr-only">{label}</span>
      )}
      {count != null && count > 1 ? (
        <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-black/75 px-0.5 text-[0.6rem] text-white">
          {count}
        </span>
      ) : null}
    </span>
  );
}
