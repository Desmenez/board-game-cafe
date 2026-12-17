import {
  CANT_STOP_COLOR_HEX,
  CANT_STOP_MAX_RUNNERS,
  type CantStopBustInfo,
  type CantStopPlayerView,
} from 'shared';
import { cn } from '../../../utils/cn';
import type { ReactNode } from 'react';

type Props = {
  view: CantStopPlayerView;
  /** Roll / stop / pairing controls — top of the side panel on desktop. */
  actions?: ReactNode;
  className?: string;
};

function ColorDot({ color, className }: { color: string; className?: string }) {
  return (
    <span
      className={cn(
        'inline-block size-2.5 shrink-0 rounded-full border border-black/35',
        className,
      )}
      style={{ background: color }}
      aria-hidden
    />
  );
}

function DiceRow({ dice }: { dice: [number, number, number, number] }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5" aria-label={`ลูกเต๋า ${dice.join('-')}`}>
      {dice.map((face, i) => (
        <span
          key={`panel-die-${i}-${face}`}
          className="flex size-8 items-center justify-center rounded-md border border-rule bg-paper-3 font-display text-base font-bold text-ink"
        >
          {face}
        </span>
      ))}
    </div>
  );
}

function BustCard({ info }: { info: CantStopBustInfo }) {
  return (
    <div
      className="rounded-lg border border-red-500/60 bg-red-950/50 px-2.5 py-2 text-sm shadow-inner"
      role="status"
    >
      <p className="mb-1.5 flex items-center gap-1.5 font-semibold text-red-200">
        <ColorDot color={CANT_STOP_COLOR_HEX[info.color]} />
        <span className="truncate">{info.playerName}</span>
        <span className="ml-auto text-xs font-bold tracking-wide uppercase">บัส!</span>
      </p>
      <DiceRow dice={info.dice} />
      <p className="mt-1.5 text-xs text-red-100/80">ตัววิ่งหาย — หมดตา</p>
    </div>
  );
}

/**
 * Side panel (desktop) / below-board (mobile).
 * Order: actions (desktop) → dice+runners → bust card.
 * Players live in the top Marrakech-style `GameHistoryDisclosure` grid roster.
 */
export function CantStopActivityPanel({ view, actions, className }: Props) {
  const active = view.players.find((p) => p.id === view.currentPlayerId);

  return (
    <aside
      className={cn(
        'card flex w-full flex-col gap-3 p-3 sm:p-3.5 lg:w-80 lg:shrink-0 xl:w-96',
        className,
      )}
      aria-label="แผงการเล่น Can't Stop"
    >
      {actions ? (
        <section className="hidden space-y-2 lg:block">
          <h3 className="text-[11px] font-semibold tracking-wide text-ink-3 uppercase">การเล่น</h3>
          {actions}
        </section>
      ) : null}

      <section
        className={cn('space-y-1.5', actions != null ? 'lg:border-t lg:border-rule lg:pt-3' : null)}
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[11px] font-semibold tracking-wide text-ink-3 uppercase">
            ลูกเต๋าล่าสุด
          </h3>
          <p className="text-xs text-ink-2">
            ตัววิ่ง{' '}
            <span className="font-semibold text-ink">
              {view.runnerCount}/{CANT_STOP_MAX_RUNNERS}
            </span>
            {active ? <span className="text-ink-3"> · {active.name}</span> : null}
          </p>
        </div>
        {view.lastDice ? (
          <DiceRow dice={view.lastDice} />
        ) : (
          <p className="text-xs text-ink-3">ยังไม่มีการทอย</p>
        )}
        {view.runnerCount > 0 ? (
          <p className="text-[11px] text-ink-3">
            คอลัมน์ตัววิ่ง:{' '}
            {Object.keys(view.runners)
              .map(Number)
              .sort((a, b) => a - b)
              .join(', ')}
          </p>
        ) : null}
      </section>

      {view.lastBustInfo ? (
        <section className="space-y-1.5 border-t border-rule pt-3">
          <h3 className="text-[11px] font-semibold tracking-wide text-red-300/90 uppercase">
            บัสล่าสุด
          </h3>
          <BustCard info={view.lastBustInfo} />
        </section>
      ) : null}
    </aside>
  );
}
