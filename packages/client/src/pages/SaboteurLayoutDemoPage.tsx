import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Slider } from '../components/ui';
import { saboteurCardImage, saboteurDrawBack } from '../games/saboteur/art';
import { DEFAULT_SABOTEUR_LAYOUT, type SaboteurBoardLayout } from '../games/saboteur/boardLayout';
import { cn } from '../utils/cn';

type EditTarget = keyof SaboteurBoardLayout;

const TARGETS: { id: EditTarget; label: string; min: number; max: number; step: number }[] = [
  { id: 'cellWidthPx', label: 'Cell width', min: 40, max: 120, step: 1 },
  { id: 'cellHeightPx', label: 'Cell height', min: 56, max: 160, step: 1 },
  { id: 'gapPx', label: 'Gap', min: 0, max: 16, step: 1 },
  { id: 'minScale', label: 'Min scale', min: 0.3, max: 1, step: 0.05 },
  { id: 'maxScale', label: 'Max scale', min: 1, max: 2, step: 0.05 },
];

export function SaboteurLayoutDemoPage() {
  const [layout, setLayout] = useState<SaboteurBoardLayout>({ ...DEFAULT_SABOTEUR_LAYOUT });
  const json = useMemo(() => JSON.stringify(layout, null, 2), [layout]);

  return (
    <div className="page app-night-page min-h-dvh p-4 text-[var(--text-primary)]">
      <div className="mx-auto flex max-w-5xl flex-col gap-4">
        <header className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-semibold">Saboteur layout lab</h1>
            <p className="m-0 text-sm text-[var(--text-muted)]">
              · /dev/saboteur-layout ·{' '}
              <Link to="/" className="underline">
                หน้าแรก
              </Link>
            </p>
          </div>
          <Button
            type="button"
            onClick={() => {
              void navigator.clipboard.writeText(json);
            }}
          >
            Copy JSON
          </Button>
        </header>

        <div className="grid gap-4 md:grid-cols-[1fr_16rem]">
          <div
            className={cn(
              'overflow-auto rounded-lg border border-rule bg-[radial-gradient(ellipse_at_center,#2a241c,#14110e)] p-4',
            )}
          >
            <div
              className="relative mx-auto"
              style={{
                width: 10 * (layout.cellWidthPx + layout.gapPx),
                height: 5 * (layout.cellHeightPx + layout.gapPx),
              }}
            >
              {[
                { x: 0, y: 2, art: 'card-001' },
                { x: 8, y: 0, art: 'goal-back' },
                { x: 8, y: 2, art: 'goal-back' },
                { x: 8, y: 4, art: 'goal-back' },
                { x: 2, y: 2, art: 'card-038' },
                { x: 4, y: 2, art: 'card-047' },
              ].map((t) => (
                <img
                  key={`${t.x}-${t.y}`}
                  src={t.art === 'goal-back' ? saboteurDrawBack() : saboteurCardImage(t.art)}
                  alt=""
                  className="absolute rounded-sm object-cover"
                  style={{
                    left: t.x * (layout.cellWidthPx + layout.gapPx),
                    top: t.y * (layout.cellHeightPx + layout.gapPx),
                    width: layout.cellWidthPx,
                    height: layout.cellHeightPx,
                  }}
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).style.opacity = '0.3';
                  }}
                />
              ))}
            </div>
          </div>

          <aside className="card space-y-3 p-3">
            {TARGETS.map((t) => (
              <Slider
                key={t.id}
                label={t.label}
                valueLabel={String(layout[t.id])}
                min={t.min}
                max={t.max}
                step={t.step}
                value={layout[t.id]}
                onChange={(e) => setLayout((prev) => ({ ...prev, [t.id]: Number(e.target.value) }))}
              />
            ))}
            <pre className="max-h-48 overflow-auto rounded bg-black/30 p-2 text-[0.7rem]">
              {json}
            </pre>
          </aside>
        </div>
      </div>
    </div>
  );
}
