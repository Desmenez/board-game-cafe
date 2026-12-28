import { useState } from 'react';
import { SD_GEM_COLORS, type SdCardDef, type SdGemColor } from 'shared';
import { GameCardActionModal } from '../../../components/game-shell';
import { cn } from '../../../utils/cn';
import {
  SD_BONUS_FRAME_CLASS,
  sdAbilityLabel,
  sdCardImageUrl,
  sdGemLabel,
  sdPlaceholderCardSrc,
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
  /** Allow click-to-zoom when no game action handler (default true). */
  inspectable?: boolean;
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

function CssCardFace({
  def,
  effectiveCost,
  associateGem,
}: {
  def: SdCardDef;
  effectiveCost?: Partial<Record<SdGemColor | 'pearl', number>>;
  associateGem?: SdGemColor | null;
}) {
  const frame = SD_BONUS_FRAME_CLASS[bonusKey(def)] ?? SD_BONUS_FRAME_CLASS.none;
  const isRoyal = def.level === 0;

  return (
    <div
      className={cn(
        'relative flex h-full flex-col justify-between rounded-md border-2 p-1 shadow-sm',
        frame,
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
  inspectable = true,
}: Props) {
  const url = sdCardImageUrl(def.id);
  const [artFailed, setArtFailed] = useState(false);
  const [inspectOpen, setInspectOpen] = useState(false);
  const showArt = Boolean(url) && !artFailed;

  const openInspect = () => {
    if (!inspectable || disabled) return;
    setInspectOpen(true);
  };

  const handleActivate = () => {
    if (disabled) return;
    if (onClick) {
      onClick();
      return;
    }
    openInspect();
  };

  const className = cn(
    'relative block overflow-hidden rounded-md transition',
    selected && 'ring-2 ring-[var(--accent)] ring-offset-1 ring-offset-[var(--bg-page)]',
    dimmed && 'opacity-45',
    (onClick || (inspectable && showArt)) &&
      !disabled &&
      'cursor-pointer hover:scale-[1.02] hover:shadow-md',
    disabled && 'cursor-not-allowed opacity-40',
  );

  const style = { width: `${widthRem}rem`, aspectRatio: '2.5/3.5' } as const;

  const face = showArt ? (
    <img
      src={url}
      alt=""
      className="absolute inset-0 h-full w-full object-cover"
      onError={() => setArtFailed(true)}
      draggable={false}
    />
  ) : (
    <CssCardFace def={def} effectiveCost={effectiveCost} associateGem={associateGem} />
  );

  const inspectBtn =
    showArt && inspectable && onClick && !disabled ? (
      <button
        type="button"
        className="absolute bottom-0.5 right-0.5 z-10 rounded bg-black/55 px-1 py-0.5 text-[0.55rem] font-semibold text-white/95 hover:bg-black/75"
        onClick={(e) => {
          e.stopPropagation();
          openInspect();
        }}
        aria-label="ขยายการ์ด"
        title="ขยาย"
      >
        ↗
      </button>
    ) : null;

  const body = (
    <>
      {face}
      {inspectBtn}
    </>
  );

  return (
    <>
      {onClick || (inspectable && (showArt || !url)) ? (
        <button
          type="button"
          onClick={disabled ? undefined : handleActivate}
          disabled={disabled}
          className={className}
          style={style}
        >
          {body}
        </button>
      ) : (
        <div className={className} style={style}>
          {body}
        </div>
      )}

      {inspectOpen ? (
        <GameCardActionModal
          open
          titleId={`sd-card-inspect-${def.id}`}
          title={def.level === 0 ? 'การ์ดราชวงศ์' : `การ์ดระดับ ${def.level}`}
          description={
            <>
              {def.points > 0 ? `${def.points} แต้ม` : 'ไม่มีแต้ม'}
              {def.crowns > 0 ? ` · มงกุฎ ${def.crowns}` : ''}
              {def.abilities.length > 0
                ? ` · ${def.abilities.map((a) => sdAbilityLabel(a)).join(' · ')}`
                : ''}
            </>
          }
          cardSrc={url || sdPlaceholderCardSrc(def.id)}
          cardAlt={def.id}
          onOpenChange={(open) => {
            if (!open) setInspectOpen(false);
          }}
        >
          <CostGems def={def} effectiveCost={effectiveCost} />
        </GameCardActionModal>
      ) : null}
    </>
  );
}
