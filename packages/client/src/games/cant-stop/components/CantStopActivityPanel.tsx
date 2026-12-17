import {
  CANT_STOP_COLOR_HEX,
  CANT_STOP_COLOR_LABEL,
  CANT_STOP_MAX_RUNNERS,
  type CantStopBustInfo,
  type CantStopLogEntry,
  type CantStopPlayerView,
  type CantStopPublicPlayer,
} from 'shared';
import { cn } from '../../../utils/cn';

type Props = {
  view: CantStopPlayerView;
  myId: string;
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

function PlayerList({
  players,
  currentPlayerId,
  myId,
}: {
  players: CantStopPublicPlayer[];
  currentPlayerId: string;
  myId: string;
}) {
  return (
    <ul className="space-y-1.5" aria-label="ผู้เล่น">
      {players.map((player) => {
        const active = player.id === currentPlayerId;
        return (
          <li
            key={player.id}
            className={cn(
              'flex items-center gap-2 rounded-lg border px-2 py-1.5 text-sm',
              active
                ? 'border-[var(--color-pear)] bg-[var(--color-pear)]/10 ring-1 ring-[var(--color-pear)]/60'
                : 'border-rule bg-paper-2',
            )}
          >
            <ColorDot color={CANT_STOP_COLOR_HEX[player.color]} />
            <span className="min-w-0 flex-1 truncate font-medium text-ink">
              {player.name}
              {player.id === myId ? (
                <span className="ml-1 text-xs font-normal text-ink-3">คุณ</span>
              ) : null}
            </span>
            <span className="shrink-0 text-xs text-ink-3">
              {CANT_STOP_COLOR_LABEL[player.color]}
            </span>
            <span
              className={cn(
                'shrink-0 rounded px-1.5 py-0.5 text-xs font-semibold',
                player.claimCount > 0 ? 'bg-emerald-500/20 text-emerald-200' : 'text-ink-3',
              )}
            >
              {player.claimCount}/3
            </span>
          </li>
        );
      })}
    </ul>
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

function LogList({ log }: { log: CantStopLogEntry[] }) {
  if (log.length === 0) {
    return <p className="text-xs text-ink-3">ยังไม่มีกิจกรรม</p>;
  }
  return (
    <ul className="max-h-48 space-y-1.5 overflow-y-auto pr-1" aria-label="บันทึกกิจกรรม">
      {log.map((entry) => (
        <li
          key={entry.id}
          className={cn(
            'rounded-md border px-2 py-1.5 text-xs leading-snug',
            entry.kind === 'bust' || entry.highlight
              ? 'border-red-500/40 bg-red-950/30 text-red-100'
              : entry.kind === 'claim' || entry.kind === 'win'
                ? 'border-amber-400/40 bg-amber-950/25 text-amber-50'
                : 'border-rule/80 bg-paper-2/80 text-ink-2',
          )}
        >
          <span className="flex items-start gap-1.5">
            {entry.color ? (
              <ColorDot color={CANT_STOP_COLOR_HEX[entry.color]} className="mt-0.5" />
            ) : (
              <span className="mt-0.5 size-2.5 shrink-0" aria-hidden />
            )}
            <span>
              {entry.playerName ? (
                <span className="font-semibold text-ink">{entry.playerName} </span>
              ) : null}
              {entry.text}
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}

/**
 * Side panel (desktop) / below-board (mobile).
 * Order: players → dice+runners → bust card → activity log.
 */
export function CantStopActivityPanel({ view, myId, className }: Props) {
  const active = view.players.find((p) => p.id === view.currentPlayerId);

  return (
    <aside
      className={cn(
        'card flex w-full flex-col gap-3 p-3 sm:p-3.5 lg:w-72 lg:shrink-0 xl:w-80',
        className,
      )}
      aria-label="แผงกิจกรรม Can't Stop"
    >
      {/* 1) Player list */}
      <section className="space-y-1.5">
        <h3 className="text-[11px] font-semibold tracking-wide text-ink-3 uppercase">ผู้เล่น</h3>
        <PlayerList players={view.players} currentPlayerId={view.currentPlayerId} myId={myId} />
      </section>

      {/* 2) Latest dice + runners x/3 */}
      <section className="space-y-1.5 border-t border-rule pt-3">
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

      {/* 3) Bust card */}
      {view.lastBustInfo ? (
        <section className="space-y-1.5 border-t border-rule pt-3">
          <h3 className="text-[11px] font-semibold tracking-wide text-red-300/90 uppercase">
            บัสล่าสุด
          </h3>
          <BustCard info={view.lastBustInfo} />
        </section>
      ) : null}

      {/* 4) Activity log */}
      <section className="min-h-0 flex-1 space-y-1.5 border-t border-rule pt-3">
        <h3 className="text-[11px] font-semibold tracking-wide text-ink-3 uppercase">
          บันทึกกิจกรรม
        </h3>
        <LogList log={view.log} />
      </section>
    </aside>
  );
}
