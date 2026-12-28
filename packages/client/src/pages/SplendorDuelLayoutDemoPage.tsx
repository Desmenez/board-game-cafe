import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { sdCardDef, type SdBoardCell, type SdTokenColor } from 'shared';
import { Button, Slider } from '../components/ui';
import { SdBoard } from '../games/splendor-duel/components/SdBoard';
import { SdCard } from '../games/splendor-duel/components/SdCard';
import { SdToken } from '../games/splendor-duel/components/SdToken';
import {
  DEFAULT_SPLENDOR_DUEL_LAYOUT,
  type SplendorDuelBoardLayout,
} from '../games/splendor-duel/boardLayout';

type ScalarField = keyof SplendorDuelBoardLayout;

const TARGETS: ReadonlyArray<{ id: ScalarField; label: string; min: number; max: number }> = [
  { id: 'boardPadding', label: 'Board padding %', min: 0, max: 12 },
  { id: 'cellGap', label: 'Cell gap', min: 0, max: 16 },
  { id: 'tokenSize', label: 'Token size %', min: 30, max: 90 },
  { id: 'pyramidGap', label: 'Pyramid gap', min: 2, max: 20 },
  { id: 'royalSize', label: 'Royal size %', min: 40, max: 120 },
];

function round(value: number): number {
  return Math.round(value * 10) / 10;
}

const SAMPLE_BOARD: SdBoardCell[][] = (() => {
  const colors: SdTokenColor[] = [
    'white',
    'blue',
    'green',
    'red',
    'black',
    'pearl',
    'gold',
    'white',
    'blue',
    'green',
    'red',
    'black',
    'gold',
    'pearl',
    'white',
    'blue',
    'green',
    'red',
    'black',
    'gold',
    'white',
    'blue',
    'green',
    'red',
    'black',
  ];
  const board: SdBoardCell[][] = [];
  let i = 0;
  for (let r = 0; r < 5; r += 1) {
    const row: SdBoardCell[] = [];
    for (let c = 0; c < 5; c += 1) {
      row.push(colors[i]!);
      i += 1;
    }
    board.push(row);
  }
  return board;
})();

export function SplendorDuelLayoutDemoPage() {
  const [layout, setLayout] = useState<SplendorDuelBoardLayout>(() =>
    structuredClone(DEFAULT_SPLENDOR_DUEL_LAYOUT),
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

  return (
    <div className="page app-night-page sd-demo min-h-dvh p-4 text-[var(--text-1)]">
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <Link to="/" className="text-sm underline">
          ← Home
        </Link>
        <h1 className="font-display text-xl font-bold">Splendor Duel layout lab</h1>
        <span className="text-xs text-[var(--text-muted)]">/dev/splendor-duel-layout</span>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
        <div className="space-y-4">
          <SdBoard board={SAMPLE_BOARD} layout={layout} selectedCells={new Set(['2,2'])} />
          <div className="flex flex-wrap items-end gap-3" style={{ gap: `${layout.pyramidGap}px` }}>
            {(['l3-01', 'l2-04', 'l1-03', 'royal-prestige'] as const).map((id) => (
              <SdCard
                key={id}
                def={sdCardDef(id)}
                widthRem={id.startsWith('royal') ? (4.5 * layout.royalSize) / 100 : 4.5}
              />
            ))}
            <div className="flex gap-1">
              {(['white', 'blue', 'pearl', 'gold'] as const).map((c) => (
                <SdToken key={c} color={c} sizeRem={(1.75 * layout.tokenSize) / 55} />
              ))}
            </div>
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
            onClick={() => setLayout(structuredClone(DEFAULT_SPLENDOR_DUEL_LAYOUT))}
          >
            Reset
          </Button>
        </aside>
      </div>
    </div>
  );
}
