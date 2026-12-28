import { SD_GEM_COLORS, type SdCardDef, type SdGemColor } from 'shared';
import { cn } from '../../../utils/cn';
import {
  SD_BONUS_FRAME_CLASS,
  sdAbilityLabel,
  sdCardImageUrl,
  sdGemLabel,
  sdImgOnError,
} from '../art';
import { SdToken } from './SdToken';

type Props = {
  def: SdCardDef;
  widthRem?: number;
  selected?: boolean;
  disabled?: boolean;
  dimmed?: boolean;
  onClick?: () => void;
  /** Show effective cost after bonuses (for purchase preview). */
  effectiveCost?: Partial<Record<SdGemColor | 'pearl', number>>;
  associateGem?: SdGemColor | null;
};

function bonusKey(def: SdCardDef): string {
  if (def.bonus === 'associate') return 'associate';
  if (def.bonus == null) return 'none';
  return def.bonus;
}

function CostGems({
  def,
  effectiveCost,
}: {
  def: SdCardDef;
  effectiveCost?: Partial<Record<SdGemColor | 'pearl', number>>;
}) {
  const items: Array<{ color: SdGemColor | 'pearl'; n: number; raw: number }> = [];
  for (const c of SD_GEM_COLORS) {
    const raw = def.cost[c];
    const n = effectiveCost?.[c] ?? raw;
    if (raw > 0 || n > 0) items.push({ color: c, n, raw });
  }
  if (def.cost.pearl > 0 || (effectiveCost?.pearl ?? 0) > 0) {
    items.push({
      color: 'pearl',
      n: effectiveCost?.pearl ?? def.cost.pearl,
      raw: def.cost.pearl,
    });
  }
  if (items.length === 0) {
    return <span className="text-[0.55rem] text-[var(--text-muted)]">ฟรี</span>;
  }
  return (
    <div className="flex flex-wrap justify-center gap-0.5">
      {items.map(({ color, n, raw }) => (
        <span key={color} className="flex items-center gap-px">
          <SdToken color={color} sizeRem={0.65} />
          <span
            className={cn('text-[0.6rem] font-bold tabular-nums', n < raw && 'text-emerald-600')}
          >
            {n}
          </span>
        </span>
      ))}
    </div>
  );
}

export function SdCard({
  def,
  widthRem = 4.5,
  selected,
  disabled,
  dimmed,
  onClick,
  effectiveCost,
  associateGem,
}: Props) {
  const url = sdCardImageUrl(def.id);
  const frame = SD_BONUS_FRAME_CLASS[bonusKey(def)] ?? SD_BONUS_FRAME_CLASS.none;
  const isRoyal = def.level === 0;

  const inner = (
    <>
      {url ? (
        <img
          src={url}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
          onError={sdImgOnError}
          draggable={false}
        />
      ) : null}
      <div
        className={cn(
          'relative flex h-full flex-col justify-between rounded-md border-2 p-1 shadow-sm',
          frame,
          url && 'bg-black/20',
        )}
      >
        <div className="flex items-start justify-between gap-0.5">
          <span className="text-[0.65rem] font-bold tabular-nums text-[var(--text-1)]">
            {def.points > 0 ? `${def.points}pt` : ''}
          </span>
          {def.crowns > 0 ? (
            <span className="text-[0.6rem] font-bold text-amber-700" title="มงกุฎ">
              ม.{def.crowns}
            </span>
          ) : null}
        </div>
        <CostGems def={def} effectiveCost={effectiveCost} />
        <div className="flex flex-col items-center gap-0.5">
          {def.bonus != null && def.bonusCount > 0 ? (
            <span className="rounded px-1 text-[0.55rem] font-semibold" title="โบนัสถาวร">
              {def.bonus === 'associate'
                ? associateGem
                  ? `A·${sdGemLabel(associateGem)}`
                  : `A×${def.bonusCount}`
                : `${sdGemLabel(def.bonus)}×${def.bonusCount}`}
            </span>
          ) : isRoyal ? (
            <span className="text-[0.55rem] font-semibold text-amber-800">ราชวงศ์</span>
          ) : null}
          {def.abilities.length > 0 ? (
            <span className="max-w-full truncate text-center text-[0.5rem] leading-tight text-[var(--text-muted)]">
              {def.abilities.map((a) => sdAbilityLabel(a)).join(' · ')}
            </span>
          ) : null}
        </div>
      </div>
    </>
  );

  const className = cn(
    'relative block overflow-hidden rounded-md transition',
    selected && 'ring-2 ring-[var(--accent)] ring-offset-1 ring-offset-[var(--bg-page)]',
    dimmed && 'opacity-45',
    onClick && !disabled && 'cursor-pointer hover:scale-[1.02] hover:shadow-md',
    disabled && 'cursor-not-allowed opacity-40',
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={disabled ? undefined : onClick}
        disabled={disabled}
        className={className}
        style={{ width: `${widthRem}rem`, aspectRatio: '2.5/3.5' }}
      >
        {inner}
      </button>
    );
  }

  return (
    <div className={className} style={{ width: `${widthRem}rem`, aspectRatio: '2.5/3.5' }}>
      {inner}
    </div>
  );
}
