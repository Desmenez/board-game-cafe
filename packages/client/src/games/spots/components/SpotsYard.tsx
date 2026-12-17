import { SPOTS_YARD_SAFE_MAX, type SpotsDieValue } from 'shared';
import { Dice } from '../../../components/ui';
import { cn } from '../../../utils/cn';
import { spotsImgOnError, spotsTreatUrl, spotsYardUrl } from '../art';
import type { SpotsBoardLayout } from '../boardLayout';

type Props = {
  yard: SpotsDieValue[];
  yardTotal: number;
  treats: number;
  layout?: SpotsBoardLayout;
  compact?: boolean;
};

export function SpotsYard({ yard, yardTotal, treats, compact }: Props) {
  const nearBust = yardTotal >= SPOTS_YARD_SAFE_MAX - 1;
  const busted = yardTotal > SPOTS_YARD_SAFE_MAX;
  const yardUrl = spotsYardUrl();
  const treatUrl = spotsTreatUrl();

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-xl border border-white/15 bg-[var(--bg-elevated)]',
        compact ? 'p-2' : 'p-3',
      )}
    >
      {yardUrl ? (
        <img
          src={yardUrl}
          alt=""
          aria-hidden
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-25"
          onError={spotsImgOnError}
        />
      ) : null}
      <div hidden={Boolean(yardUrl)} className="pointer-events-none absolute inset-0 bg-gradient-to-br from-emerald-900/40 to-stone-900/60" />

      <div className="relative flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs uppercase tracking-wide text-ink-3">Yard</p>
          <p
            className={cn(
              'font-mono text-lg font-semibold',
              busted && 'text-red-400',
              nearBust && !busted && 'text-amber-300',
            )}
          >
            {yardTotal}
            <span className="text-sm font-normal text-ink-3"> / {SPOTS_YARD_SAFE_MAX}</span>
          </p>
          {nearBust && !busted ? (
            <p className="text-[0.7rem] text-amber-300">ใกล้บัส — รวมเกิน 7 จะบัส</p>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-amber-700/40">
            {treatUrl ? (
              <img
                src={treatUrl}
                alt="treat"
                className="h-full w-full object-cover"
                onError={spotsImgOnError}
              />
            ) : null}
            <span
              hidden={Boolean(treatUrl)}
              className="text-[0.65rem] font-bold text-amber-100"
            >
              treat
            </span>
          </div>
          <span className="font-mono text-base font-semibold">{treats}</span>
        </div>
      </div>

      <div className="relative mt-2 flex min-h-9 flex-wrap gap-1">
        {yard.length === 0 ? (
          <span className="text-xs text-ink-3">ยังไม่มีลูกเต๋าฝัง</span>
        ) : (
          yard.map((v, i) => <Dice key={`${v}-${i}`} value={v} size="sm" aria-label={`${v}`} />)
        )}
      </div>
    </div>
  );
}
