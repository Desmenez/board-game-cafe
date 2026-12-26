import { DFD_SPECIES_DEFS, type DfdSkeleton, type DfdSpecies } from 'shared';
import { cn } from '../../../utils/cn';
import { dfdBadgeUrl, dfdImgOnError, dfdSpeciesLabel, dfdTileUrl } from '../art';

function SkeletonGrid({ skeleton }: { skeleton: DfdSkeleton }) {
  const def = DFD_SPECIES_DEFS[skeleton.species as DfdSpecies];
  const byKey = new Map<string, (typeof skeleton.pieces)[number]>(
    skeleton.pieces.map((p) => [`${p.pieceRow},${p.pieceCol}`, p]),
  );
  const pieceSet = new Set<string>(def.pieces.map((p) => `${p.row},${p.col}`));

  return (
    <div
      className="relative grid gap-0.5"
      style={{
        gridTemplateColumns: `repeat(${def.shapeCols}, minmax(0, 1.75rem))`,
        gridTemplateRows: `repeat(${def.shapeRows}, minmax(0, 1.75rem))`,
      }}
      title={`${dfdSpeciesLabel(skeleton.species)}${skeleton.completed ? ' · ครบ' : ''}`}
    >
      {Array.from({ length: def.shapeRows }, (_, row) =>
        Array.from({ length: def.shapeCols }, (_, col) => {
          const key = `${row},${col}`;
          if (!pieceSet.has(key)) {
            return <div key={key} className="opacity-0" aria-hidden />;
          }
          const tile = byKey.get(key);
          if (tile) {
            return (
              <img
                key={key}
                src={dfdTileUrl(tile.artKey)}
                alt=""
                className="h-full w-full rounded-sm object-cover"
                onError={dfdImgOnError}
                draggable={false}
              />
            );
          }
          return (
            <div
              key={key}
              className="rounded-sm border border-dashed border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40"
              aria-hidden
            />
          );
        }),
      )}
      {skeleton.completed ? (
        <img
          src={dfdBadgeUrl(skeleton.species)}
          alt=""
          className="pointer-events-none absolute -right-1 -top-1 h-5 w-5 object-contain drop-shadow"
          onError={dfdImgOnError}
          aria-hidden
        />
      ) : null}
    </div>
  );
}

export function DfdMuseum({
  museum,
  title,
  score,
  completedCount,
  compact,
}: {
  museum: readonly DfdSkeleton[];
  title: string;
  score: number;
  completedCount: number;
  compact?: boolean;
}) {
  return (
    <section className={cn('space-y-2', compact && 'space-y-1')}>
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-sm font-semibold">{title}</h3>
        <p className="text-xs tabular-nums text-[var(--text-muted)]">
          {score} แต้ม · ไดโน {completedCount}/4
        </p>
      </header>
      {museum.length === 0 ? (
        <p className="text-xs text-[var(--text-muted)]">ยังไม่มีฟอสซิล</p>
      ) : (
        <div className="flex flex-wrap gap-3">
          {museum.map((sk) => (
            <div
              key={sk.id}
              className={cn(
                'rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 p-1.5',
                sk.completed && 'ring-1 ring-amber-500/40',
              )}
            >
              <SkeletonGrid skeleton={sk} />
              <p className="mt-1 max-w-[6rem] truncate text-[0.65rem] text-[var(--text-muted)]">
                {dfdSpeciesLabel(sk.species)}
              </p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
