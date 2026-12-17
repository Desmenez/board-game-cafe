import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Slider } from '../components/ui';
import { SpotsBoardFrame } from '../games/spots/components/SpotsBoardFrame';
import { DEFAULT_SPOTS_LAYOUT, type SpotsBoardLayout } from '../games/spots/boardLayout';

type ScalarField =
  | 'yardLeft'
  | 'yardTop'
  | 'yardWidth'
  | 'treatLeft'
  | 'treatTop'
  | 'treatSize'
  | 'dieLeft'
  | 'dieTop'
  | 'diePitch'
  | 'dieSize'
  | 'dogRowTop'
  | 'dogWidth'
  | 'dogGap';

const TARGETS: ReadonlyArray<{ id: ScalarField; label: string; min: number; max: number }> = [
  { id: 'yardLeft', label: 'Yard origin left', min: 20, max: 80 },
  { id: 'yardTop', label: 'Yard origin top', min: 50, max: 95 },
  { id: 'yardWidth', label: 'Yard width', min: 20, max: 70 },
  { id: 'treatLeft', label: 'Treat left', min: 5, max: 40 },
  { id: 'treatTop', label: 'Treat top', min: 50, max: 95 },
  { id: 'treatSize', label: 'Treat size', min: 3, max: 12 },
  { id: 'dieLeft', label: 'Die slot origin left', min: 20, max: 80 },
  { id: 'dieTop', label: 'Die slot origin top', min: 50, max: 95 },
  { id: 'diePitch', label: 'Die slot pitch', min: 3, max: 14 },
  { id: 'dieSize', label: 'Die size', min: 3, max: 12 },
  { id: 'dogRowTop', label: 'Dog row top', min: 10, max: 50 },
  { id: 'dogWidth', label: 'Dog width', min: 8, max: 22 },
  { id: 'dogGap', label: 'Dog gap', min: 0.5, max: 8 },
];

function round(value: number): number {
  return Math.round(value * 10) / 10;
}

function scalarValue(layout: SpotsBoardLayout, target: ScalarField): number {
  switch (target) {
    case 'yardLeft':
      return layout.yardOrigin.left;
    case 'yardTop':
      return layout.yardOrigin.top;
    case 'yardWidth':
      return layout.yardWidth;
    case 'treatLeft':
      return layout.treatSlot.left;
    case 'treatTop':
      return layout.treatSlot.top;
    case 'treatSize':
      return layout.treatSize;
    case 'dieLeft':
      return layout.dieSlotOrigin.left;
    case 'dieTop':
      return layout.dieSlotOrigin.top;
    case 'diePitch':
      return layout.dieSlotPitch;
    case 'dieSize':
      return layout.dieSize;
    case 'dogRowTop':
      return layout.dogRowTop;
    case 'dogWidth':
      return layout.dogWidth;
    case 'dogGap':
      return layout.dogGap;
  }
}

function withScalar(
  layout: SpotsBoardLayout,
  target: ScalarField,
  value: number,
): SpotsBoardLayout {
  const next = round(value);
  switch (target) {
    case 'yardLeft':
      return { ...layout, yardOrigin: { ...layout.yardOrigin, left: next } };
    case 'yardTop':
      return { ...layout, yardOrigin: { ...layout.yardOrigin, top: next } };
    case 'yardWidth':
      return { ...layout, yardWidth: next };
    case 'treatLeft':
      return { ...layout, treatSlot: { ...layout.treatSlot, left: next } };
    case 'treatTop':
      return { ...layout, treatSlot: { ...layout.treatSlot, top: next } };
    case 'treatSize':
      return { ...layout, treatSize: next };
    case 'dieLeft':
      return { ...layout, dieSlotOrigin: { ...layout.dieSlotOrigin, left: next } };
    case 'dieTop':
      return { ...layout, dieSlotOrigin: { ...layout.dieSlotOrigin, top: next } };
    case 'diePitch':
      return { ...layout, dieSlotPitch: next };
    case 'dieSize':
      return { ...layout, dieSize: next };
    case 'dogRowTop':
      return { ...layout, dogRowTop: next };
    case 'dogWidth':
      return { ...layout, dogWidth: next };
    case 'dogGap':
      return { ...layout, dogGap: next };
  }
}

export function SpotsLayoutDemoPage() {
  const [layout, setLayout] = useState<SpotsBoardLayout>(() =>
    structuredClone(DEFAULT_SPOTS_LAYOUT),
  );
  const [target, setTarget] = useState<ScalarField>('yardLeft');
  const [showGuides, setShowGuides] = useState(true);
  const [copied, setCopied] = useState(false);

  const activeTarget = useMemo(
    () => TARGETS.find((t) => t.id === target) ?? TARGETS[0]!,
    [target],
  );

  const updateScalar = useCallback(
    (value: number) => {
      setLayout((current) => withScalar(current, target, value));
    },
    [target],
  );

  const nudge = useCallback(
    (amount: number) => {
      setLayout((current) => {
        const next = Math.min(
          activeTarget.max,
          Math.max(activeTarget.min, scalarValue(current, target) + amount),
        );
        return withScalar(current, target, next);
      });
    },
    [activeTarget.max, activeTarget.min, target],
  );

  const copyJson = useCallback(async () => {
    const json = `${JSON.stringify(layout, null, 2)}\n`;
    await navigator.clipboard.writeText(json);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  }, [layout]);

  return (
    <div className="spots-demo app-night-page min-h-dvh p-4 text-[var(--text-1)]">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
        <header className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs uppercase tracking-wide text-ink-3">Layout lab</p>
            <h1 className="text-2xl font-semibold">Spots</h1>
          </div>
          <Link className="text-sm text-[var(--color-pear)] underline" to="/">
            ← Home
          </Link>
        </header>

        <SpotsBoardFrame layout={layout} showGuides={showGuides} dogCount={4} buriedCount={4} />

        <section className="card space-y-3 p-4">
          <div className="flex flex-wrap gap-2">
            {TARGETS.map((t) => (
              <Button
                key={t.id}
                size="xs"
                variant={t.id === target ? 'primary' : 'ghost'}
                onClick={() => setTarget(t.id)}
              >
                {t.label}
              </Button>
            ))}
          </div>

          <Slider
            label={activeTarget.label}
            valueLabel={String(scalarValue(layout, target))}
            min={activeTarget.min}
            max={activeTarget.max}
            step={0.5}
            value={scalarValue(layout, target)}
            onChange={(e) => updateScalar(Number(e.target.value))}
            className="max-w-md"
          />
          <div className="flex flex-wrap gap-2">
            <Button size="xs" variant="secondary" onClick={() => nudge(-0.5)}>
              −0.5
            </Button>
            <Button size="xs" variant="secondary" onClick={() => nudge(0.5)}>
              +0.5
            </Button>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setShowGuides((v) => !v)}
            >
              Guides: {showGuides ? 'on' : 'off'}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setLayout(structuredClone(DEFAULT_SPOTS_LAYOUT))}
            >
              Reset
            </Button>
            <Button size="sm" variant="primary" onClick={() => void copyJson()}>
              {copied ? 'Copied!' : 'Copy JSON'}
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}
