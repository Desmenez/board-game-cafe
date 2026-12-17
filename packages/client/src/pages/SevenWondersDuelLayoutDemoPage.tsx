import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  SWD_PROGRESS_TOKENS,
  SWD_WONDERS,
  buildSwdStructureSlots,
  type SwdPlayerView,
} from 'shared';
import { Button, Slider } from '../components/ui';
import { SwdBoardFrame } from '../games/7-wonders-duel/components/SwdBoardFrame';
import { SwdProgressFace } from '../games/7-wonders-duel/components/SwdProgressFace';
import { SwdProgressTooltip } from '../games/7-wonders-duel/components/SwdProgressTooltip';
import { SwdWonderFace } from '../games/7-wonders-duel/components/SwdWonderFace';
import { swdWonderMetaLine } from '../games/7-wonders-duel/labels';
import {
  DEFAULT_SWD_LAYOUT,
  type SevenWondersDuelBoardLayout,
} from '../games/7-wonders-duel/boardLayout';

type ScalarField =
  | 'originLeft'
  | 'originTop'
  | 'structureCardWidth'
  | 'structureRowGap'
  | 'structureColGap'
  | 'trackLeft'
  | 'trackTop'
  | 'trackLength'
  | 'tokenSize';

const TARGETS: ReadonlyArray<{ id: ScalarField; label: string; min: number; max: number }> = [
  { id: 'originLeft', label: 'Structure origin left', min: 30, max: 70 },
  { id: 'originTop', label: 'Structure origin top', min: 20, max: 70 },
  { id: 'structureCardWidth', label: 'Card width % (fallback)', min: 8, max: 22 },
  { id: 'structureRowGap', label: 'Row gap % (fallback)', min: 8, max: 22 },
  { id: 'structureColGap', label: 'Col gap % (fallback)', min: 4, max: 14 },
  { id: 'trackLeft', label: 'Military track left', min: 30, max: 70 },
  { id: 'trackTop', label: 'Military track top', min: 2, max: 20 },
  { id: 'trackLength', label: 'Military track length', min: 40, max: 90 },
  { id: 'tokenSize', label: 'Conflict token size', min: 1.5, max: 6 },
];

function round(value: number): number {
  return Math.round(value * 10) / 10;
}

function scalarValue(layout: SevenWondersDuelBoardLayout, target: ScalarField): number {
  switch (target) {
    case 'originLeft':
      return layout.structureOrigin.left;
    case 'originTop':
      return layout.structureOrigin.top;
    case 'structureCardWidth':
      return layout.structureCardWidth;
    case 'structureRowGap':
      return layout.structureRowGap;
    case 'structureColGap':
      return layout.structureColGap;
    case 'trackLeft':
      return layout.militaryTrack.origin.left;
    case 'trackTop':
      return layout.militaryTrack.origin.top;
    case 'trackLength':
      return layout.militaryTrack.length;
    case 'tokenSize':
      return layout.militaryTrack.tokenSize;
  }
}

function withScalar(
  layout: SevenWondersDuelBoardLayout,
  target: ScalarField,
  value: number,
): SevenWondersDuelBoardLayout {
  const next = round(value);
  switch (target) {
    case 'originLeft':
      return { ...layout, structureOrigin: { ...layout.structureOrigin, left: next } };
    case 'originTop':
      return { ...layout, structureOrigin: { ...layout.structureOrigin, top: next } };
    case 'structureCardWidth':
      return { ...layout, structureCardWidth: next };
    case 'structureRowGap':
      return { ...layout, structureRowGap: next };
    case 'structureColGap':
      return { ...layout, structureColGap: next };
    case 'trackLeft':
      return {
        ...layout,
        militaryTrack: {
          ...layout.militaryTrack,
          origin: { ...layout.militaryTrack.origin, left: next },
        },
      };
    case 'trackTop':
      return {
        ...layout,
        militaryTrack: {
          ...layout.militaryTrack,
          origin: { ...layout.militaryTrack.origin, top: next },
        },
      };
    case 'trackLength':
      return { ...layout, militaryTrack: { ...layout.militaryTrack, length: next } };
    case 'tokenSize':
      return { ...layout, militaryTrack: { ...layout.militaryTrack, tokenSize: next } };
  }
}

function mockView(age: 1 | 2 | 3): SwdPlayerView {
  const slots = buildSwdStructureSlots(age);
  return {
    phase: 'playing',
    age,
    myPlayerId: 'p1',
    currentPlayerId: 'p1',
    canAct: true,
    players: [
      {
        id: 'p1',
        name: 'Alice',
        coins: 7,
        buildings: [],
        wonders: [],
        progress: [],
        scienceSymbols: [],
      },
      {
        id: 'p2',
        name: 'Bob',
        coins: 7,
        buildings: [],
        wonders: [],
        progress: [],
        scienceSymbols: [],
      },
    ],
    conflictPawn: 2,
    conflictFromMySide: 2,
    militaryLoot: [
      { pos: 3, coins: 2 },
      { pos: 6, coins: 5 },
    ],
    structure: slots.map((s, i) => ({
      slotIndex: s.index,
      row: s.row,
      col: s.col,
      absCol: s.absCol,
      accessible: s.coveredBy.length === 0,
      faceUp: s.faceUp,
      removed: false,
      card: s.faceUp
        ? {
            id: `demo-${i}`,
            name: `Card ${i}`,
            artKey: 'cards/lumber-yard',
            age,
            color: 'brown',
            coinCost: 0,
            resourceCost: {},
            vp: 0,
            shields: 0,
            effects: [],
          }
        : null,
      cardBack: `age-${age}` as const,
    })),
    discard: [],
    boardProgress: [],
    draftOffer: [],
    draftPickIndex: 0,
    wondersBuiltCount: 0,
    pendingDestroy: null,
    pendingLibrary: null,
    libraryOptions: [],
    ageStarterChooserId: null,
    buildCosts: {},
    wonderCosts: {},
    discardValue: 2,
    myUnbuiltWonders: [],
    result: null,
  };
}

export function SevenWondersDuelLayoutDemoPage() {
  const [layout, setLayout] = useState(() => structuredClone(DEFAULT_SWD_LAYOUT));
  const [target, setTarget] = useState<ScalarField>('originLeft');
  const [age, setAge] = useState<1 | 2 | 3>(1);
  const [copied, setCopied] = useState(false);
  const [showLabels, setShowLabels] = useState(true);

  const activeTarget = useMemo(() => TARGETS.find((t) => t.id === target) ?? TARGETS[0]!, [target]);
  const view = useMemo(() => mockView(age), [age]);

  const updateScalar = useCallback(
    (value: number) => setLayout((current) => withScalar(current, target, value)),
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

  const copyLayout = async () => {
    await navigator.clipboard.writeText(
      `export const DEFAULT_SWD_LAYOUT: SevenWondersDuelBoardLayout = ${JSON.stringify(layout, null, 2)};\n`,
    );
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="page app-night-page min-h-dvh p-4 md:p-6">
      <div className="mx-auto flex max-w-7xl flex-col gap-4">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs opacity-60">
              <Link to="/" className="underline">
                Home
              </Link>{' '}
              · 7 Wonders Duel layout lab
            </p>
            <h1 className="text-xl font-semibold">Board layout · Copy JSON</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={copyLayout}>
              {copied ? 'Copied!' : 'Copy JSON'}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setLayout(structuredClone(DEFAULT_SWD_LAYOUT))}
            >
              Reset
            </Button>
          </div>
        </header>

        <div className="grid gap-4 lg:grid-cols-[18rem_1fr]">
          <aside className="card space-y-3 p-3">
            <label className="block text-xs">
              Age
              <select
                className="mt-1 w-full rounded border border-white/20 bg-transparent px-2 py-1"
                value={age}
                onChange={(e) => setAge(Number(e.target.value) as 1 | 2 | 3)}
              >
                <option value={1}>I</option>
                <option value={2}>II</option>
                <option value={3}>III</option>
              </select>
            </label>
            <label className="block text-xs">
              Target
              <select
                className="mt-1 w-full rounded border border-white/20 bg-transparent px-2 py-1"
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
            <Slider
              label={activeTarget.label}
              min={activeTarget.min}
              max={activeTarget.max}
              step={0.1}
              value={scalarValue(layout, target)}
              valueLabel={`${scalarValue(layout, target)}%`}
              onChange={(event) => updateScalar(Number(event.target.value))}
            />
            <div className="flex gap-2">
              <Button type="button" variant="secondary" onClick={() => nudge(-0.5)}>
                −0.5
              </Button>
              <Button type="button" variant="secondary" onClick={() => nudge(0.5)}>
                +0.5
              </Button>
            </div>
            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={showLabels}
                onChange={(e) => setShowLabels(e.target.checked)}
              />
              Show slot labels
            </label>
          </aside>

          <div className="space-y-3">
            <p className="text-xs text-ink-2">
              Live board uses pixel sizing (ResizeObserver). Percent sliders still tune military
              track + Copy JSON defaults.
            </p>
            <SwdBoardFrame view={view} layout={layout} showLabels={showLabels} />

            <section className="card space-y-2 p-3">
              <h2 className="text-sm font-semibold">Wonders (2×2-style grid)</h2>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {SWD_WONDERS.map((w) => (
                  <div key={w.id} className="min-w-0">
                    <SwdWonderFace wonder={w} size="md" className="!w-full" imageWidth={200} />
                    <p className="mt-1 truncate text-[0.65rem] text-ink-2">
                      {swdWonderMetaLine(w)}
                    </p>
                  </div>
                ))}
              </div>
              <p className="text-xs text-ink-2">Face-down wonder back</p>
              <SwdWonderFace wonder={SWD_WONDERS[0]!} faceDown size="md" />
            </section>

            <section className="card space-y-2 p-3">
              <h2 className="text-sm font-semibold">
                Progress tokens (hover / focus / tap for Thai tip)
              </h2>
              <div className="flex flex-wrap gap-2">
                {SWD_PROGRESS_TOKENS.map((t) => (
                  <div key={t.id} className="flex flex-col items-center gap-0.5">
                    <SwdProgressTooltip token={t}>
                      <SwdProgressFace token={t} size="md" />
                    </SwdProgressTooltip>
                    <span className="max-w-[4.5rem] truncate text-center text-[0.55rem] text-ink-2">
                      {t.name}
                    </span>
                  </div>
                ))}
              </div>
              <p className="text-xs text-ink-2">Face-down progress back</p>
              <SwdProgressTooltip token={SWD_PROGRESS_TOKENS[0]!} disabled>
                <SwdProgressFace token={SWD_PROGRESS_TOKENS[0]!} faceDown size="md" />
              </SwdProgressTooltip>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
