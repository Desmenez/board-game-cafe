import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { sdCardDef, type SdBoardCell, type SdTokenColor } from 'shared';
import { Button, Slider } from '../components/ui';
import {
  sdBoardImageUrl,
  sdCardBackImageUrl,
  sdVictoryTileImageUrl,
} from '../games/splendor-duel/art';
import { SdBoard } from '../games/splendor-duel/components/SdBoard';
import { SdCard } from '../games/splendor-duel/components/SdCard';
import { SdToken } from '../games/splendor-duel/components/SdToken';
import { SdVictoryTile } from '../games/splendor-duel/components/SdVictoryTile';
import {
  DEFAULT_SPLENDOR_DUEL_LAYOUT,
  type SplendorDuelBoardLayout,
} from '../games/splendor-duel/boardLayout';

type ScalarField =
  | 'cellWidth'
  | 'cellHeight'
  | 'tokenSize'
  | 'pyramidGap'
  | 'royalSize'
  | 'colShift'
  | 'rowShift';

const TARGETS: ReadonlyArray<{ id: ScalarField; label: string; min: number; max: number }> = [
  { id: 'colShift', label: 'Cols shift %', min: -4, max: 4 },
  { id: 'rowShift', label: 'Rows shift %', min: -4, max: 4 },
  { id: 'cellWidth', label: 'Cell width %', min: 10, max: 18 },
  { id: 'cellHeight', label: 'Cell height %', min: 12, max: 22 },
  { id: 'tokenSize', label: 'Token size %', min: 40, max: 95 },
  { id: 'pyramidGap', label: 'Pyramid gap', min: 2, max: 20 },
  { id: 'royalSize', label: 'Royal size %', min: 40, max: 120 },
];

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

function shiftCenters(
  centers: SplendorDuelBoardLayout['colCenters'],
  delta: number,
): SplendorDuelBoardLayout['colCenters'] {
  return centers.map((v) => round(v + delta)) as SplendorDuelBoardLayout['colCenters'];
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
  const [colShift, setColShift] = useState(0);
  const [rowShift, setRowShift] = useState(0);
  const [target, setTarget] = useState<ScalarField>('tokenSize');
  const [copied, setCopied] = useState(false);
  const [boardSide, setBoardSide] = useState<'front' | 'back'>('front');
  const [debugCells, setDebugCells] = useState(false);
  const activeTarget = useMemo(() => TARGETS.find((t) => t.id === target) ?? TARGETS[0]!, [target]);

  const liveLayout = useMemo<SplendorDuelBoardLayout>(
    () => ({
      ...layout,
      colCenters: shiftCenters(DEFAULT_SPLENDOR_DUEL_LAYOUT.colCenters, colShift),
      rowCenters: shiftCenters(DEFAULT_SPLENDOR_DUEL_LAYOUT.rowCenters, rowShift),
    }),
    [layout, colShift, rowShift],
  );

  const updateScalar = useCallback(
    (value: number) => {
      const v = round(value);
      if (target === 'colShift') {
        setColShift(v);
        return;
      }
      if (target === 'rowShift') {
        setRowShift(v);
        return;
      }
      setLayout((prev) => ({ ...prev, [target]: v }));
    },
    [target],
  );

  const sliderValue =
    target === 'colShift' ? colShift : target === 'rowShift' ? rowShift : layout[target];

  const copyJson = async () => {
    await navigator.clipboard.writeText(JSON.stringify(liveLayout, null, 2));
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    // Inline paddingTop beats `.page { padding-top: 32px }` so the heading clears `.status-bar`.
    <div
      className="page app-night-page sd-demo min-h-dvh px-4 pb-8 text-[var(--text-1)]"
      style={{ paddingTop: '4.25rem' }}
    >
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <Link to="/" className="text-sm underline">
          ← Home
        </Link>
        <h1 className="font-display text-xl font-bold">Splendor Duel layout lab</h1>
        <span className="text-xs text-[var(--text-muted)]">/dev/splendor-duel-layout</span>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
        <div className="space-y-4">
          {boardSide === 'front' ? (
            <SdBoard
              board={SAMPLE_BOARD}
              layout={liveLayout}
              selectedCells={new Set(['2,2'])}
              debugCells={debugCells}
            />
          ) : (
            <img
              src={sdBoardImageUrl('back')}
              alt="board back"
              className="mx-auto w-full max-w-xl rounded-xl shadow-inner"
            />
          )}
          <SdVictoryTile side="front" />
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
            {([1, 2, 3, 'royal'] as const).map((level) => (
              <img
                key={String(level)}
                src={sdCardBackImageUrl(level)}
                alt={`back ${level}`}
                className="h-20 w-auto rounded shadow"
              />
            ))}
            <img
              src={sdVictoryTileImageUrl('back')}
              alt="victory tile back"
              className="h-16 w-auto rounded shadow"
            />
          </div>
        </div>

        <aside className="card space-y-3 p-4 text-sm">
          <label className="flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={layout.showBoardArt}
              onChange={(e) => setLayout((prev) => ({ ...prev, showBoardArt: e.target.checked }))}
            />
            Show board art
          </label>
          <label className="flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={debugCells}
              onChange={(e) => setDebugCells(e.target.checked)}
            />
            Debug cell outlines
          </label>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant={boardSide === 'front' ? 'primary' : 'secondary'}
              onClick={() => setBoardSide('front')}
            >
              Front
            </Button>
            <Button
              size="sm"
              variant={boardSide === 'back' ? 'primary' : 'secondary'}
              onClick={() => setBoardSide('back')}
            >
              Back
            </Button>
          </div>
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
              <span className="tabular-nums">{sliderValue}</span>
            </div>
            <Slider
              min={activeTarget.min}
              max={activeTarget.max}
              step={0.05}
              value={sliderValue}
              onChange={(e) => updateScalar(Number(e.target.value))}
            />
          </div>
          <Button size="sm" onClick={() => void copyJson()}>
            {copied ? 'Copied!' : 'Copy JSON'}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setLayout(structuredClone(DEFAULT_SPLENDOR_DUEL_LAYOUT));
              setColShift(0);
              setRowShift(0);
            }}
          >
            Reset
          </Button>
        </aside>
      </div>
    </div>
  );
}
