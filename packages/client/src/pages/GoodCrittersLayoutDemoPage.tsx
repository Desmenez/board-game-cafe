import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Slider } from '../components/ui';
import {
  DEFAULT_GOODCRITTERS_LAYOUT,
  type GoodCrittersBoardLayout,
} from '../games/goodcritters/boardLayout';
import {
  gcBossRingUrl,
  gcImgOnError,
  gcLootBackUrl,
  gcStandeeUrl,
} from '../games/goodcritters/art';

type ScalarField =
  | 'centerLeft'
  | 'centerTop'
  | 'centerWidth'
  | 'pileLeft'
  | 'pileTop'
  | 'pileSize'
  | 'bossLeft'
  | 'bossTop'
  | 'bossSize'
  | 'seatRadius'
  | 'standeeSize'
  | 'threatSize';

const TARGETS: ReadonlyArray<{ id: ScalarField; label: string; min: number; max: number }> = [
  { id: 'centerLeft', label: 'Center loot left', min: 20, max: 80 },
  { id: 'centerTop', label: 'Center loot top', min: 20, max: 80 },
  { id: 'centerWidth', label: 'Center loot width', min: 20, max: 80 },
  { id: 'pileLeft', label: 'Pile left', min: 5, max: 40 },
  { id: 'pileTop', label: 'Pile top', min: 5, max: 40 },
  { id: 'pileSize', label: 'Pile size', min: 4, max: 20 },
  { id: 'bossLeft', label: 'Boss ring left', min: 20, max: 80 },
  { id: 'bossTop', label: 'Boss ring top', min: 5, max: 40 },
  { id: 'bossSize', label: 'Boss ring size', min: 6, max: 24 },
  { id: 'seatRadius', label: 'Seat ring radius', min: 20, max: 48 },
  { id: 'standeeSize', label: 'Standee size', min: 6, max: 18 },
  { id: 'threatSize', label: 'Threat size', min: 4, max: 14 },
];

function round(value: number): number {
  return Math.round(value * 10) / 10;
}

function scalarValue(layout: GoodCrittersBoardLayout, target: ScalarField): number {
  switch (target) {
    case 'centerLeft':
      return layout.centerLoot.left;
    case 'centerTop':
      return layout.centerLoot.top;
    case 'centerWidth':
      return layout.centerLootWidth;
    case 'pileLeft':
      return layout.pile.left;
    case 'pileTop':
      return layout.pile.top;
    case 'pileSize':
      return layout.pileSize;
    case 'bossLeft':
      return layout.bossRing.left;
    case 'bossTop':
      return layout.bossRing.top;
    case 'bossSize':
      return layout.bossRingSize;
    case 'seatRadius':
      return layout.seatRingRadius;
    case 'standeeSize':
      return layout.seatStandeeSize;
    case 'threatSize':
      return layout.threatSize;
  }
}

function withScalar(
  layout: GoodCrittersBoardLayout,
  target: ScalarField,
  value: number,
): GoodCrittersBoardLayout {
  const next = round(value);
  switch (target) {
    case 'centerLeft':
      return { ...layout, centerLoot: { ...layout.centerLoot, left: next } };
    case 'centerTop':
      return { ...layout, centerLoot: { ...layout.centerLoot, top: next } };
    case 'centerWidth':
      return { ...layout, centerLootWidth: next };
    case 'pileLeft':
      return { ...layout, pile: { ...layout.pile, left: next } };
    case 'pileTop':
      return { ...layout, pile: { ...layout.pile, top: next } };
    case 'pileSize':
      return { ...layout, pileSize: next };
    case 'bossLeft':
      return { ...layout, bossRing: { ...layout.bossRing, left: next } };
    case 'bossTop':
      return { ...layout, bossRing: { ...layout.bossRing, top: next } };
    case 'bossSize':
      return { ...layout, bossRingSize: next };
    case 'seatRadius':
      return { ...layout, seatRingRadius: next };
    case 'standeeSize':
      return { ...layout, seatStandeeSize: next };
    case 'threatSize':
      return { ...layout, threatSize: next };
  }
}

export function GoodCrittersLayoutDemoPage() {
  const [layout, setLayout] = useState<GoodCrittersBoardLayout>(() =>
    structuredClone(DEFAULT_GOODCRITTERS_LAYOUT),
  );
  const [target, setTarget] = useState<ScalarField>('centerLeft');
  const [copied, setCopied] = useState(false);
  const activeTarget = useMemo(() => TARGETS.find((t) => t.id === target) ?? TARGETS[0]!, [target]);

  const updateScalar = useCallback(
    (value: number) => {
      setLayout((prev) => withScalar(prev, target, value));
    },
    [target],
  );

  const copyJson = async () => {
    await navigator.clipboard.writeText(JSON.stringify(layout, null, 2));
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  const seats = ['ana', 'bruno', 'lima', 'roxy'] as const;

  return (
    <div className="page app-night-page gc-demo min-h-dvh p-4 text-[var(--text-1)]">
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <Link to="/" className="text-sm underline">
          ← Home
        </Link>
        <h1 className="font-display text-xl font-bold">GoodCritters layout lab</h1>
        <span className="text-xs text-[var(--text-muted)]">/dev/goodcritters-layout</span>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
        <div className="relative mx-auto aspect-[4/3] w-full max-w-3xl overflow-hidden rounded-xl border border-[var(--border-1)] bg-[linear-gradient(160deg,#1a2f28_0%,#243b32_45%,#1a2520_100%)]">
          <div
            className="absolute"
            style={{
              left: `${layout.pile.left}%`,
              top: `${layout.pile.top}%`,
              width: `${layout.pileSize}%`,
              transform: 'translate(-50%, -50%)',
            }}
          >
            <img src={gcLootBackUrl()} alt="" className="w-full rounded" onError={gcImgOnError} />
          </div>
          <div
            className="absolute"
            style={{
              left: `${layout.bossRing.left}%`,
              top: `${layout.bossRing.top}%`,
              width: `${layout.bossRingSize}%`,
              transform: 'translate(-50%, -50%)',
            }}
          >
            <img src={gcBossRingUrl()} alt="" className="w-full" onError={gcImgOnError} />
          </div>
          <div
            className="absolute flex flex-wrap justify-center gap-1 rounded border border-dashed border-white/30 p-2"
            style={{
              left: `${layout.centerLoot.left}%`,
              top: `${layout.centerLoot.top}%`,
              width: `${layout.centerLootWidth}%`,
              transform: 'translate(-50%, -50%)',
            }}
          >
            <span className="text-[10px] text-white/70">center loot</span>
          </div>
          {seats.map((id, i) => {
            const angle = -90 + (360 / seats.length) * i;
            const rad = (angle * Math.PI) / 180;
            const left = 50 + layout.seatRingRadius * Math.cos(rad);
            const top = 50 + layout.seatRingRadius * Math.sin(rad);
            return (
              <div
                key={id}
                className="absolute"
                style={{
                  left: `${left}%`,
                  top: `${top}%`,
                  width: `${layout.seatStandeeSize}%`,
                  transform: 'translate(-50%, -50%)',
                }}
              >
                <img src={gcStandeeUrl(id)} alt={id} className="w-full" onError={gcImgOnError} />
              </div>
            );
          })}
        </div>

        <aside className="flex flex-col gap-3 rounded-lg border border-[var(--border-1)] bg-[var(--bg-elevated)] p-3">
          <label className="text-sm">
            Target
            <select
              className="mt-1 w-full rounded border border-[var(--border-1)] bg-[var(--bg-page)] px-2 py-1"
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
          <div>
            <div className="mb-1 flex justify-between text-xs">
              <span>{activeTarget.label}</span>
              <span>{scalarValue(layout, target)}</span>
            </div>
            <Slider
              min={activeTarget.min}
              max={activeTarget.max}
              step={0.5}
              value={scalarValue(layout, target)}
              onChange={(e) => updateScalar(Number(e.target.value))}
            />
            <div className="mt-2 flex gap-2">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => updateScalar(scalarValue(layout, target) - 0.5)}
              >
                −0.5
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => updateScalar(scalarValue(layout, target) + 0.5)}
              >
                +0.5
              </Button>
            </div>
          </div>
          <Button size="sm" onClick={() => void copyJson()}>
            {copied ? 'Copied!' : 'Copy JSON'}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setLayout(structuredClone(DEFAULT_GOODCRITTERS_LAYOUT))}
          >
            Reset
          </Button>
          <pre className="max-h-48 overflow-auto rounded bg-black/30 p-2 text-[10px]">
            {JSON.stringify(layout, null, 2)}
          </pre>
        </aside>
      </div>
    </div>
  );
}
