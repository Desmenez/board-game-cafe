import type { SwdPlayerView } from 'shared';
import { cn } from '../../../utils/cn';
import { DEFAULT_SWD_LAYOUT, swdConflictLeft } from '../boardLayout';
import { SwdProgressFace } from './SwdProgressFace';
import { SwdProgressTooltip } from './SwdProgressTooltip';

type Props = {
  view: SwdPlayerView;
  className?: string;
};

const TRACK_MARKS = [-9, -6, -3, 0, 3, 6, 9] as const;

/**
 * Slim full-width chrome: military conflict track (left) + board progress tokens (right).
 */
export function SwdTopBar({ view, className }: Props) {
  const layout = DEFAULT_SWD_LAYOUT;
  const pawnLeft = swdConflictLeft(layout, view.conflictFromMySide);
  const myIndex = view.players.findIndex((p) => p.id === view.myPlayerId);
  const mirror = myIndex === 0;
  const lootFromMySide = (pos: number) => (mirror ? -pos : pos);

  return (
    <div
      className={cn(
        'flex flex-col gap-2 rounded-lg border border-white/10 bg-slate-950/90 px-2 py-1.5 sm:flex-row sm:items-center sm:gap-3 sm:px-3',
        className,
      )}
    >
      <div className="min-w-0 flex-1">
        <div className="mb-0.5 flex items-center justify-between gap-2 text-[0.55rem] font-medium tracking-wide text-white/45 uppercase">
          <span>Military</span>
          <span className="tabular-nums text-rose-200/80">
            {view.conflictFromMySide > 0 ? '+' : ''}
            {view.conflictFromMySide}
          </span>
        </div>
        <div className="relative h-8 w-full">
          <div
            className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-gradient-to-r from-sky-700 via-stone-400 to-rose-700"
            style={{
              left: `${layout.militaryTrack.origin.left - layout.militaryTrack.length / 2}%`,
              width: `${layout.militaryTrack.length}%`,
            }}
          />
          {TRACK_MARKS.map((pos) => {
            const markLeft = swdConflictLeft(layout, pos);
            const isCapital = Math.abs(pos) === 9;
            const isVp = Math.abs(pos) === 6 || Math.abs(pos) === 3;
            return (
              <div
                key={pos}
                className={cn(
                  'absolute top-1/2 -translate-x-1/2 -translate-y-1/2',
                  isCapital
                    ? 'h-3.5 w-3.5 rounded-sm border border-white/50 bg-slate-800'
                    : isVp
                      ? 'h-2.5 w-0.5 bg-amber-200/70'
                      : 'h-2 w-px bg-white/35',
                )}
                style={{ left: `${markLeft}%` }}
                title={String(pos)}
              />
            );
          })}
          {view.militaryLoot.map((loot) => (
            <div
              key={`loot-${loot.pos}`}
              className="absolute top-0 -translate-x-1/2 rounded bg-amber-900/85 px-1 text-[0.55rem] font-semibold leading-tight text-amber-100"
              style={{
                left: `${swdConflictLeft(layout, lootFromMySide(loot.pos))}%`,
              }}
            >
              −{loot.coins}
            </div>
          ))}
          <div
            className="absolute top-1/2 z-[1] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-rose-600 shadow-md shadow-rose-900/40"
            style={{
              left: `${pawnLeft}%`,
              width: '1.05rem',
              height: '1.05rem',
            }}
            title={`Conflict ${view.conflictFromMySide}`}
            aria-label={`Conflict pawn at ${view.conflictFromMySide}`}
          />
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5 border-t border-white/10 pt-1.5 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-3">
        <span className="hidden text-[0.55rem] font-medium tracking-wide text-white/45 uppercase sm:inline">
          Progress
        </span>
        <div className="flex items-center gap-1.5">
          {view.boardProgress.map((token) => (
            <SwdProgressTooltip key={token.id} token={token}>
              <SwdProgressFace token={token} size="sm" className="!h-9 !w-9" />
            </SwdProgressTooltip>
          ))}
          {view.boardProgress.length === 0 ? (
            <span className="text-[0.65rem] text-white/40">—</span>
          ) : null}
        </div>
      </div>
    </div>
  );
}
