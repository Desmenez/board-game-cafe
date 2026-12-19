import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  SWD_PROGRESS_TOKENS,
  SWD_WONDERS,
  buildSwdStructureSlots,
  type SwdPlayerView,
} from 'shared';
import { Button, Slider } from '../components/ui';
import { ActionPanel } from '../games/7-wonders-duel/components/ActionPanel';
import { AgeStructureBoard } from '../games/7-wonders-duel/components/AgeStructureBoard';
import { MilitaryTrack } from '../games/7-wonders-duel/components/MilitaryTrack';
import { PlayerTableau } from '../games/7-wonders-duel/components/PlayerTableau';
import { SwdBoardFrame } from '../games/7-wonders-duel/components/SwdBoardFrame';
import { SwdProgressFace } from '../games/7-wonders-duel/components/SwdProgressFace';
import { SwdProgressTooltip } from '../games/7-wonders-duel/components/SwdProgressTooltip';
import { SwdWonderFace } from '../games/7-wonders-duel/components/SwdWonderFace';
import { swdWonderMetaLine } from '../games/7-wonders-duel/labels';
import { buildSwdPlayLayoutMock } from '../games/7-wonders-duel/mockPlayView';
import {
  DEFAULT_SWD_LAYOUT,
  SWD_CONFLICT_POSITIONS,
  SWD_LOOT_POSITIONS,
  type SevenWondersDuelBoardLayout,
  type SwdConflictPos,
  type SwdLootPos,
} from '../games/7-wonders-duel/boardLayout';
import { cn } from '../utils/cn';

type ScalarField =
  | 'originLeft'
  | 'originTop'
  | 'structureCardWidth'
  | 'structureRowGap'
  | 'structureColGap'
  | 'trackLeft'
  | 'trackTop'
  | 'trackLength'
  | 'tokenSize'
  | 'conflictTokenSize'
  | 'progressTokenSize'
  | 'lootCoverSize';

type EditTarget =
  | { kind: 'scalar'; id: ScalarField }
  | { kind: 'conflict'; pos: SwdConflictPos; axis: 'left' | 'top' }
  | { kind: 'progress'; index: number; axis: 'left' | 'top' }
  | { kind: 'loot'; pos: SwdLootPos; axis: 'left' | 'top' };

const SCALAR_TARGETS: ReadonlyArray<{ id: ScalarField; label: string; min: number; max: number }> =
  [
    { id: 'originLeft', label: 'Structure origin left', min: 30, max: 70 },
    { id: 'originTop', label: 'Structure origin top', min: 20, max: 70 },
    { id: 'structureCardWidth', label: 'Card width % (fallback)', min: 8, max: 22 },
    { id: 'structureRowGap', label: 'Row gap % (fallback)', min: 8, max: 22 },
    { id: 'structureColGap', label: 'Col gap % (fallback)', min: 4, max: 14 },
    { id: 'trackLeft', label: 'CSS track left', min: 30, max: 70 },
    { id: 'trackTop', label: 'CSS track top', min: 2, max: 20 },
    { id: 'trackLength', label: 'CSS track length', min: 40, max: 90 },
    { id: 'tokenSize', label: 'CSS conflict token size', min: 1.5, max: 6 },
    { id: 'conflictTokenSize', label: 'Art conflict token size', min: 2, max: 8 },
    { id: 'progressTokenSize', label: 'Art progress token size', min: 5, max: 14 },
    { id: 'lootCoverSize', label: 'Art loot cover size', min: 3, max: 10 },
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
    case 'conflictTokenSize':
      return layout.conflictTokenSize;
    case 'progressTokenSize':
      return layout.progressTokenSize;
    case 'lootCoverSize':
      return layout.lootCoverSize;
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
    case 'conflictTokenSize':
      return { ...layout, conflictTokenSize: next };
    case 'progressTokenSize':
      return { ...layout, progressTokenSize: next };
    case 'lootCoverSize':
      return { ...layout, lootCoverSize: next };
  }
}

function targetValue(layout: SevenWondersDuelBoardLayout, target: EditTarget): number {
  switch (target.kind) {
    case 'scalar':
      return scalarValue(layout, target.id);
    case 'conflict':
      return layout.conflictSlots[target.pos][target.axis];
    case 'progress':
      return layout.progressWells[target.index]?.[target.axis] ?? 0;
    case 'loot':
      return layout.lootSlots[target.pos][target.axis];
  }
}

function withTarget(
  layout: SevenWondersDuelBoardLayout,
  target: EditTarget,
  value: number,
): SevenWondersDuelBoardLayout {
  const next = round(value);
  switch (target.kind) {
    case 'scalar':
      return withScalar(layout, target.id, next);
    case 'conflict': {
      const slot = { ...layout.conflictSlots[target.pos], [target.axis]: next };
      return {
        ...layout,
        conflictSlots: { ...layout.conflictSlots, [target.pos]: slot },
      };
    }
    case 'progress': {
      const wells = layout.progressWells.map((well, i) =>
        i === target.index ? { ...well, [target.axis]: next } : well,
      );
      return { ...layout, progressWells: wells };
    }
    case 'loot': {
      const slot = { ...layout.lootSlots[target.pos], [target.axis]: next };
      return {
        ...layout,
        lootSlots: { ...layout.lootSlots, [target.pos]: slot },
      };
    }
  }
}

function targetBounds(target: EditTarget): { min: number; max: number; label: string } {
  switch (target.kind) {
    case 'scalar': {
      const meta = SCALAR_TARGETS.find((t) => t.id === target.id)!;
      return { min: meta.min, max: meta.max, label: meta.label };
    }
    case 'conflict':
      return {
        min: 0,
        max: 100,
        label: `Conflict ${target.pos} ${target.axis}`,
      };
    case 'progress':
      return {
        min: 0,
        max: 100,
        label: `Progress well ${target.index + 1} ${target.axis}`,
      };
    case 'loot':
      return {
        min: 0,
        max: 100,
        label: `Loot ${target.pos} ${target.axis}`,
      };
  }
}

function mockView(
  age: 1 | 2 | 3,
  conflictPawn: number,
  takenLoot: boolean,
  seatIndex: 0 | 1,
): SwdPlayerView {
  const slots = buildSwdStructureSlots(age);
  const militaryLoot = takenLoot
    ? [
        { pos: -3, coins: 2 },
        { pos: 6, coins: 5 },
      ]
    : [
        { pos: -6, coins: 5 },
        { pos: -3, coins: 2 },
        { pos: 3, coins: 2 },
        { pos: 6, coins: 5 },
      ];
  const myPlayerId = seatIndex === 0 ? 'p1' : 'p2';
  return {
    phase: 'playing',
    age,
    myPlayerId,
    // Opponent's turn so the pear ring shows on the far capital in screenshots.
    currentPlayerId: seatIndex === 0 ? 'p2' : 'p1',
    canAct: true,
    players: [
      {
        id: 'p1',
        name: 'Alice Longname',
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
    conflictPawn,
    conflictFromMySide: seatIndex === 0 ? -conflictPawn : conflictPawn,
    militaryLoot,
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
    boardProgress: SWD_PROGRESS_TOKENS.slice(0, 5),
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
    motion: null,
  };
}

export function SevenWondersDuelLayoutDemoPage() {
  const [layout, setLayout] = useState(() => structuredClone(DEFAULT_SWD_LAYOUT));
  const [target, setTarget] = useState<EditTarget>({ kind: 'scalar', id: 'conflictTokenSize' });
  const [age, setAge] = useState<1 | 2 | 3>(1);
  const [conflictPawn, setConflictPawn] = useState(2);
  const [takenLoot, setTakenLoot] = useState(false);
  const [seatIndex, setSeatIndex] = useState<0 | 1>(1);
  const [copied, setCopied] = useState(false);
  const [showLabels, setShowLabels] = useState(true);
  const [showBoardGuides, setShowBoardGuides] = useState(true);
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  const [selectedWonderId, setSelectedWonderId] = useState<string | null>(null);

  const bounds = useMemo(() => targetBounds(target), [target]);
  const view = useMemo(
    () => mockView(age, conflictPawn, takenLoot, seatIndex),
    [age, conflictPawn, takenLoot, seatIndex],
  );
  const playView = useMemo(
    () => buildSwdPlayLayoutMock({ age: 3, conflictPawn: 4, seatIndex: 1 }),
    [],
  );
  const playMe = playView.players.find((p) => p.id === playView.myPlayerId)!;
  const playOpponent = playView.players.find((p) => p.id !== playView.myPlayerId)!;

  const updateValue = useCallback(
    (value: number) => setLayout((current) => withTarget(current, target, value)),
    [target],
  );

  const nudge = useCallback(
    (amount: number) => {
      setLayout((current) => {
        const next = Math.min(
          bounds.max,
          Math.max(bounds.min, targetValue(current, target) + amount),
        );
        return withTarget(current, target, next);
      });
    },
    [bounds.max, bounds.min, target],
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
      <div className="mx-auto flex w-full max-w-[1680px] flex-col gap-4">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs opacity-60">
              <Link to="/" className="underline">
                Home
              </Link>{' '}
              · 7 Wonders Duel layout lab
            </p>
            <h1 className="text-xl font-semibold">Play layout + board overlay lab</h1>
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

        <section
          id="swd-play-layout-preview"
          className="space-y-2 rounded-xl border border-amber-500/30 bg-slate-950/40 p-2 sm:p-3"
        >
          <div className="flex flex-wrap items-end justify-between gap-2 px-1">
            <div>
              <h2 className="text-sm font-semibold text-amber-100">3-column play layout preview</h2>
              <p className="text-xs text-ink-2">
                Age III mock with stacked built cards, 4 wonders/side, printed military board.
              </p>
            </div>
          </div>
          <MilitaryTrack view={playView} layout={layout} />
          <div
            className={cn(
              'grid gap-2',
              'lg:grid-cols-[minmax(15rem,1fr)_minmax(20rem,1.25fr)_minmax(15rem,1fr)]',
              'xl:grid-cols-[minmax(16rem,1fr)_minmax(22rem,1.35fr)_minmax(16rem,1fr)]',
            )}
          >
            <PlayerTableau player={playOpponent} myId={playView.myPlayerId} isCurrent={false} />
            <div className="flex min-w-0 flex-col gap-2">
              <div className="mx-auto w-fit rounded-full border border-amber-400/50 bg-amber-500/15 px-3 py-1 text-center text-xs font-medium text-amber-100">
                ยุค {playView.age} · ตาของคุณ
              </div>
              <section className="overflow-visible rounded-xl border border-white/10 bg-[radial-gradient(ellipse_at_center,#1e293b_0%,#0f172a_75%)] px-1.5 py-2 sm:px-2">
                <AgeStructureBoard
                  view={playView}
                  selectedSlot={selectedSlot}
                  onSelectSlot={setSelectedSlot}
                  hideAgeLabel
                  maxPyramidHeight={320}
                />
              </section>
              <ActionPanel
                view={playView}
                selectedSlot={selectedSlot}
                selectedWonderId={selectedWonderId}
                onSelectWonder={setSelectedWonderId}
                compact
                onBuild={() => setSelectedSlot(null)}
                onDiscard={() => setSelectedSlot(null)}
                onWonder={() => {
                  setSelectedSlot(null);
                  setSelectedWonderId(null);
                }}
              />
            </div>
            <PlayerTableau
              player={playMe}
              myId={playView.myPlayerId}
              isCurrent
              selectableWonderIds={playView.myUnbuiltWonders.map((w) => w.id)}
              selectedWonderId={selectedWonderId}
              onSelectWonder={setSelectedWonderId}
            />
          </div>
        </section>

        <h2 className="text-sm font-semibold text-ink-2">Printed board overlay lab</h2>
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
              Seat (viewer)
              <select
                className="mt-1 w-full rounded border border-white/20 bg-transparent px-2 py-1"
                value={seatIndex}
                onChange={(e) => setSeatIndex(Number(e.target.value) as 0 | 1)}
              >
                <option value={0}>P0 (mirror overlays)</option>
                <option value={1}>P1 (art space)</option>
              </select>
            </label>
            <label className="block text-xs">
              Conflict pawn (absolute)
              <select
                className="mt-1 w-full rounded border border-white/20 bg-transparent px-2 py-1"
                value={conflictPawn}
                onChange={(e) => setConflictPawn(Number(e.target.value))}
              >
                {SWD_CONFLICT_POSITIONS.map((pos) => (
                  <option key={pos} value={pos}>
                    {pos}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-xs">
              Edit target
              <select
                className="mt-1 w-full rounded border border-white/20 bg-transparent px-2 py-1"
                value={
                  target.kind === 'scalar'
                    ? `scalar:${target.id}`
                    : target.kind === 'conflict'
                      ? `conflict:${target.pos}:${target.axis}`
                      : target.kind === 'progress'
                        ? `progress:${target.index}:${target.axis}`
                        : `loot:${target.pos}:${target.axis}`
                }
                onChange={(e) => {
                  const [kind, a, b] = e.target.value.split(':');
                  if (kind === 'scalar') {
                    setTarget({ kind: 'scalar', id: a as ScalarField });
                  } else if (kind === 'conflict') {
                    setTarget({
                      kind: 'conflict',
                      pos: Number(a) as SwdConflictPos,
                      axis: b as 'left' | 'top',
                    });
                  } else if (kind === 'progress') {
                    setTarget({
                      kind: 'progress',
                      index: Number(a),
                      axis: b as 'left' | 'top',
                    });
                  } else if (kind === 'loot') {
                    setTarget({
                      kind: 'loot',
                      pos: Number(a) as SwdLootPos,
                      axis: b as 'left' | 'top',
                    });
                  }
                }}
              >
                <optgroup label="Sizes / structure">
                  {SCALAR_TARGETS.map((t) => (
                    <option key={t.id} value={`scalar:${t.id}`}>
                      {t.label}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Conflict slots (art %)">
                  {SWD_CONFLICT_POSITIONS.flatMap((pos) => [
                    <option key={`${pos}-left`} value={`conflict:${pos}:left`}>
                      Conflict {pos} left
                    </option>,
                    <option key={`${pos}-top`} value={`conflict:${pos}:top`}>
                      Conflict {pos} top
                    </option>,
                  ])}
                </optgroup>
                <optgroup label="Progress wells (art %)">
                  {[0, 1, 2, 3, 4].flatMap((index) => [
                    <option key={`p${index}-left`} value={`progress:${index}:left`}>
                      Progress {index + 1} left
                    </option>,
                    <option key={`p${index}-top`} value={`progress:${index}:top`}>
                      Progress {index + 1} top
                    </option>,
                  ])}
                </optgroup>
                <optgroup label="Loot covers (art %)">
                  {SWD_LOOT_POSITIONS.flatMap((pos) => [
                    <option key={`l${pos}-left`} value={`loot:${pos}:left`}>
                      Loot {pos} left
                    </option>,
                    <option key={`l${pos}-top`} value={`loot:${pos}:top`}>
                      Loot {pos} top
                    </option>,
                  ])}
                </optgroup>
              </select>
            </label>
            <Slider
              label={bounds.label}
              min={bounds.min}
              max={bounds.max}
              step={0.1}
              value={targetValue(layout, target)}
              valueLabel={`${targetValue(layout, target)}%`}
              onChange={(event) => updateValue(Number(event.target.value))}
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
            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={showBoardGuides}
                onChange={(e) => setShowBoardGuides(e.target.checked)}
              />
              Show progress well guides
            </label>
            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={takenLoot}
                onChange={(e) => setTakenLoot(e.target.checked)}
              />
              Mid-game loot (hide −6 &amp; +3 badges)
            </label>
            <Button
              type="button"
              variant="secondary"
              className="w-full"
              onClick={() => {
                setConflictPawn(4);
                setTakenLoot(true);
              }}
            >
              Mid-game preset (pawn +4, one side looted)
            </Button>
          </aside>

          <div className="space-y-3">
            <p className="text-xs text-ink-2">
              Printed board uses Cloudinary <code>a_-90</code> + pinned version. Nudge conflict /
              progress / loot % then Copy JSON into <code>boardLayout.ts</code>.
            </p>
            <SwdBoardFrame
              view={view}
              layout={layout}
              showLabels={showLabels}
              showBoardGuides={showBoardGuides}
              mode="lab"
            />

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
