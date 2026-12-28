import {
  SD_GEM_COLORS,
  sdCardDef,
  sdEffectiveBonusColor,
  type SdGemColor,
  type SdPublicSeat,
} from 'shared';
import { cn } from '../../../utils/cn';
import { sdGemLabel } from '../art';
import { SdCard } from './SdCard';

type Props = {
  seat: SdPublicSeat;
  title?: string;
  compact?: boolean;
};

function groupByBonus(seat: SdPublicSeat): Record<SdGemColor | 'gray', SdPublicSeat['purchased']> {
  const out: Record<SdGemColor | 'gray', SdPublicSeat['purchased']> = {
    white: [],
    blue: [],
    green: [],
    red: [],
    black: [],
    gray: [],
  };
  for (const card of seat.purchased) {
    const color = sdEffectiveBonusColor(card);
    if (color) out[color].push(card);
    else out.gray.push(card);
  }
  return out;
}

export function SdPurchased({ seat, title, compact }: Props) {
  const groups = groupByBonus(seat);
  const maxColorPrestige = Math.max(...SD_GEM_COLORS.map((c) => seat.colorPrestige[c] ?? 0));

  return (
    <section className="card space-y-2 p-3">
      {title ? <h3 className="text-sm font-semibold">{title}</h3> : null}
      <div className="flex flex-wrap gap-2 text-xs text-[var(--text-muted)]">
        <span>ศักดิ์ศรี {seat.prestige}</span>
        <span>มงกุฎ {seat.crowns}</span>
        <span>จอง {seat.reservedCount}</span>
      </div>
      <div className="space-y-2">
        {SD_GEM_COLORS.map((color) => {
          const cards = groups[color];
          const bonus = seat.bonuses[color];
          const cp = seat.colorPrestige[color] ?? 0;
          if (cards.length === 0 && bonus === 0 && cp === 0) return null;
          return (
            <div key={color}>
              <p
                className={cn(
                  'mb-1 text-xs font-medium',
                  cp >= 10 && 'text-emerald-500',
                  cp === maxColorPrestige && maxColorPrestige > 0 && 'underline',
                )}
              >
                {sdGemLabel(color)} — โบนัส {bonus} · คะแนนสี {cp}
              </p>
              {!compact ? (
                <div className="flex flex-wrap gap-1">
                  {cards.map((c) => {
                    const def = sdCardDef(c.cardId);
                    return (
                      <SdCard
                        key={`${c.cardId}-${c.overlayOnCardId ?? ''}`}
                        def={def}
                        widthRem={2.75}
                        associateGem={c.associateColor}
                      />
                    );
                  })}
                </div>
              ) : (
                <span className="tabular-nums">{cards.length} ใบ</span>
              )}
            </div>
          );
        })}
        {groups.gray.length > 0 ? (
          <div>
            <p className="mb-1 text-xs font-medium text-[var(--text-muted)]">ไม่มีโบนัสสี</p>
            {!compact ? (
              <div className="flex flex-wrap gap-1">
                {groups.gray.map((c) => (
                  <SdCard key={c.cardId} def={sdCardDef(c.cardId)} widthRem={2.75} />
                ))}
              </div>
            ) : (
              <span className="tabular-nums">{groups.gray.length} ใบ</span>
            )}
          </div>
        ) : null}
      </div>
      {seat.royals.length > 0 ? (
        <div>
          <p className="mb-1 text-xs font-medium">ราชวงศ์</p>
          <div className="flex flex-wrap gap-1">
            {seat.royals.map((id) => (
              <SdCard key={id} def={sdCardDef(id)} widthRem={2.75} />
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}
