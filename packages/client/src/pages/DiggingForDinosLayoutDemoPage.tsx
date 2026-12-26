import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Slider } from '../components/ui';
import { dfdBackUrl, dfdImgOnError, dfdTileUrl, dfdTokenUrl } from '../games/digging-for-dinos/art';
import {
  DEFAULT_DIGGING_FOR_DINOS_LAYOUT,
  type DiggingForDinosBoardLayout,
} from '../games/digging-for-dinos/boardLayout';

type ScalarField = 'gridPadding' | 'cellGap' | 'tokenSize' | 'eraStackWidth' | 'museumSkeletonGap';

const TARGETS: ReadonlyArray<{ id: ScalarField; label: string; min: number; max: number }> = [
  { id: 'gridPadding', label: 'Grid padding %', min: 0, max: 12 },
  { id: 'cellGap', label: 'Cell gap px', min: 0, max: 16 },
  { id: 'tokenSize', label: 'Token size %', min: 30, max: 80 },
  { id: 'eraStackWidth', label: 'Era stack width', min: 8, max: 24 },
  { id: 'museumSkeletonGap', label: 'Museum gap', min: 2, max: 20 },
];

function round(value: number): number {
  return Math.round(value * 10) / 10;
}

const SAMPLE_TILES = [
  'velociraptor-r0',
  'deinosuchus-c0',
  'spinosaurus-r0c0',
  'pterodactyl-r0c1',
  'tyrannosaurus-r0c1',
  'brontosaurus-r1c1',
  'stegosaurus-r0c2',
  'triceratops-r1c2',
  'velociraptor-r1',
  'deinosuchus-c1',
  'spinosaurus-r1c1',
  'pterodactyl-r1c0',
  'tyrannosaurus-r1c0',
  'brontosaurus-r0c2',
  'stegosaurus-r1c0',
  'triceratops-r0c0',
] as const;

export function DiggingForDinosLayoutDemoPage() {
  const [layout, setLayout] = useState<DiggingForDinosBoardLayout>(() =>
    structuredClone(DEFAULT_DIGGING_FOR_DINOS_LAYOUT),
  );
  const [target, setTarget] = useState<ScalarField>('tokenSize');
  const [copied, setCopied] = useState(false);
  const activeTarget = useMemo(() => TARGETS.find((t) => t.id === target) ?? TARGETS[0]!, [target]);

  const updateScalar = useCallback(
    (value: number) => {
      setLayout((prev) => ({ ...prev, [target]: round(value) }));
    },
    [target],
  );

  const copyJson = async () => {
    await navigator.clipboard.writeText(JSON.stringify(layout, null, 2));
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  const size = 4;

  return (
    <div className="page app-night-page dfd-demo min-h-dvh p-4 text-[var(--text-1)]">
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <Link to="/" className="text-sm underline">
          ← Home
        </Link>
        <h1 className="font-display text-xl font-bold">Digging for Dinos layout lab</h1>
        <span className="text-xs text-[var(--text-muted)]">/dev/digging-for-dinos-layout</span>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
        <div className="space-y-3">
          <div className="flex gap-3">
            {([1, 2, 3] as const).map((era) => (
              <img
                key={era}
                src={dfdBackUrl(era)}
                alt={`back ${era}`}
                className="h-16 w-auto rounded shadow"
                style={{ width: `${layout.eraStackWidth}%`, maxWidth: '4.5rem' }}
                onError={dfdImgOnError}
              />
            ))}
          </div>
          <div
            className="relative mx-auto grid w-full max-w-xl overflow-hidden rounded-xl border border-[var(--border-1)] bg-[linear-gradient(160deg,#2a2418_0%,#3d3424_45%,#1e1a12_100%)]"
            style={{
              gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))`,
              gap: `${layout.cellGap}px`,
              padding: `${layout.gridPadding}%`,
            }}
          >
            {SAMPLE_TILES.map((artKey, i) => {
              const row = Math.floor(i / size);
              const col = i % size;
              const showToken = i === 0 || i === 5 || i === 10 || i === 15;
              const colors = ['orange', 'green', 'purple', 'blue'] as const;
              const faces = ['orthogonal', 'diagonal'] as const;
              return (
                <div
                  key={artKey}
                  className="relative aspect-square overflow-hidden rounded-md border border-white/10"
                >
                  <img
                    src={dfdTileUrl(artKey)}
                    alt={artKey}
                    className="absolute inset-0 h-full w-full object-cover"
                    onError={dfdImgOnError}
                  />
                  {showToken ? (
                    <img
                      src={dfdTokenUrl(colors[i % 4]!, faces[i % 2]!)}
                      alt=""
                      className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 object-contain drop-shadow"
                      style={{
                        width: `${layout.tokenSize}%`,
                        height: `${layout.tokenSize}%`,
                      }}
                      onError={dfdImgOnError}
                    />
                  ) : null}
                  <span className="absolute bottom-0.5 left-0.5 text-[0.55rem] text-white/70">
                    {row},{col}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <aside className="card space-y-3 p-4 text-sm">
          <label className="block space-y-1">
            <span className="text-xs text-[var(--text-muted)]">Target</span>
            <select
              className="w-full rounded border border-[var(--border-1)] bg-[var(--bg-elevated)] px-2 py-1"
              value={target}
              onChange={(e) => setTarget(e.target.value as ScalarField)}
            >
              {TARGETS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>
          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span>{activeTarget.label}</span>
              <span className="tabular-nums">{layout[target]}</span>
            </div>
            <Slider
              min={activeTarget.min}
              max={activeTarget.max}
              step={0.5}
              value={layout[target]}
              onChange={(e) => updateScalar(Number(e.target.value))}
            />
          </div>
          <Button size="sm" onClick={() => void copyJson()}>
            {copied ? 'Copied!' : 'Copy JSON'}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setLayout(structuredClone(DEFAULT_DIGGING_FOR_DINOS_LAYOUT))}
          >
            Reset
          </Button>
          <pre className="max-h-64 overflow-auto rounded bg-black/30 p-2 text-[0.65rem]">
            {JSON.stringify(layout, null, 2)}
          </pre>
        </aside>
      </div>
    </div>
  );
}
