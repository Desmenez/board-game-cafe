import { useState } from 'react';
import { SD_VICTORY_COLOR_PRESTIGE, SD_VICTORY_CROWNS, SD_VICTORY_PRESTIGE } from 'shared';
import { cn } from '../../../utils/cn';
import { sdVictoryTileImageUrl } from '../art';

type Props = {
  className?: string;
  /** Show the back side (dev / reference). */
  side?: 'front' | 'back';
};

export function SdVictoryTile({ className, side = 'front' }: Props) {
  const url = sdVictoryTileImageUrl(side);
  const [failed, setFailed] = useState(false);

  return (
    <div className={cn('card flex items-center gap-3 p-2', className)}>
      {url && !failed ? (
        <img
          src={url}
          alt="แผ่นชัยชนะ"
          className="h-16 w-auto shrink-0 rounded shadow-sm"
          onError={() => setFailed(true)}
          draggable={false}
        />
      ) : (
        <div className="flex h-16 w-12 shrink-0 items-center justify-center rounded border-2 border-amber-600/60 bg-amber-100 text-[0.55rem] font-bold text-amber-900">
          WIN
        </div>
      )}
      <div className="min-w-0 text-xs leading-snug text-[var(--text-muted)]">
        <p className="mb-0.5 font-semibold text-[var(--text-1)]">เงื่อนไขชนะ (อย่างใดอย่างหนึ่ง)</p>
        <ul className="m-0 list-disc space-y-0.5 pl-4">
          <li>{SD_VICTORY_PRESTIGE} คะแนนศักดิ์ศรี</li>
          <li>{SD_VICTORY_CROWNS} มงกุฎ</li>
          <li>{SD_VICTORY_COLOR_PRESTIGE} แต้มในสีเดียวกัน</li>
        </ul>
      </div>
    </div>
  );
}
