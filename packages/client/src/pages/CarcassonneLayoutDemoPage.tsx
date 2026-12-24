import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { CarcassonneBoardTileView, CarcassonnePlayerView } from 'shared';
import { Button, Slider } from '../components/ui';
import {
  DEFAULT_CARCASSONNE_LAYOUT,
  type CarcassonneBoardLayout,
} from '../games/carcassonne/boardLayout';
import { CarcassonneBoard } from '../games/carcassonne/components/CarcassonneBoard';
import { CarcassonneGame } from '../games/carcassonne/CarcassonneGame';
import '../games/carcassonne/carcassonne.css';

type EditTarget = keyof CarcassonneBoardLayout;

const TARGETS: { id: EditTarget; label: string; min: number; max: number; step: number }[] = [
  { id: 'tileSize', label: 'Tile size %', min: 6, max: 18, step: 0.5 },
  { id: 'gap', label: 'Gap %', min: 0, max: 2, step: 0.05 },
  { id: 'meepleSize', label: 'Meeple % of tile', min: 16, max: 40, step: 1 },
  { id: 'pad', label: 'Pad %', min: 2, max: 16, step: 0.5 },
];

function demoBoard(): CarcassonneBoardTileView[] {
  return [
    {
      id: 'tile-1',
      letter: 'D',
      artKey: 'city-parallel-road-01',
      x: 0,
      y: 0,
      rotation: 0,
      meeples: [],
    },
    {
      // artBaseRotation 1 — logical rot 2 so displayRot = 1; farmer must stay board-upright
      id: 'tile-2',
      letter: 'V',
      artKey: 'road-curve-01',
      x: 1,
      y: 0,
      rotation: 2,
      meeples: [
        {
          id: 'm1',
          playerId: 'p1',
          color: 'red',
          kind: 'field',
          featureIndex: 0,
          farmer: true,
        },
      ],
    },
    {
      // City on N at rot 0 → city on E at rot 1; meeple must sit on the east city
      id: 'tile-3',
      letter: 'E',
      artKey: 'city-one-side-01',
      x: 0,
      y: -1,
      rotation: 1,
      meeples: [
        {
          id: 'm2',
          playerId: 'p2',
          color: 'blue',
          kind: 'city',
          featureIndex: 0,
          farmer: false,
        },
      ],
    },
    {
      id: 'tile-4',
      letter: 'E',
      artKey: 'city-one-side-02',
      x: -1,
      y: 0,
      rotation: 2,
      meeples: [
        {
          id: 'm3',
          playerId: 'p1',
          color: 'yellow',
          kind: 'city',
          featureIndex: 0,
          farmer: false,
        },
      ],
    },
    {
      // artBaseRotation 3 (I) — last placed so choice buttons show
      id: 'tile-5',
      letter: 'I',
      artKey: 'city-adjacent-separate-01',
      x: 1,
      y: -1,
      rotation: 1,
      meeples: [],
    },
  ];
}

function mockView(board: CarcassonneBoardTileView[]): CarcassonnePlayerView {
  return {
    phase: 'placing_tile',
    playerOrder: ['p1', 'p2'],
    players: [
      {
        id: 'p1',
        name: 'แดง',
        color: 'red',
        score: 6,
        meeplesInSupply: 5,
        meeplesOnBoard: 2,
      },
      {
        id: 'p2',
        name: 'น้ำเงิน',
        color: 'blue',
        score: 4,
        meeplesInSupply: 6,
        meeplesOnBoard: 1,
      },
    ],
    currentPlayerId: 'p1',
    isAwaitingMe: true,
    board,
    drawPileCount: 60,
    discardedCount: 0,
    drawnTile: { id: 'tile-99', letter: 'U', artKey: 'road-straight-01' },
    lastPlacedTileId: null,
    legalTilePlacements: [
      { x: 1, y: -1, rotation: 0 },
      { x: 1, y: -1, rotation: 2 },
      { x: 0, y: 1, rotation: 0 },
      { x: 0, y: 1, rotation: 1 },
      { x: 0, y: 1, rotation: 2 },
      { x: 0, y: 1, rotation: 3 },
    ],
    legalMeepleSlots: [],
    lastScoreEvents: [],
    lastEvent: 'เลย์เอาต์แล็บ — ปรับขนาดไทล์แล้ว Copy JSON',
    result: null,
  };
}

export function CarcassonneLayoutDemoPage() {
  const [layout, setLayout] = useState<CarcassonneBoardLayout>(() =>
    structuredClone(DEFAULT_CARCASSONNE_LAYOUT),
  );
  const [target, setTarget] = useState<EditTarget>('tileSize');
  const [copied, setCopied] = useState(false);
  const [previewGame, setPreviewGame] = useState(false);
  const board = useMemo(() => demoBoard(), []);
  const view = useMemo(() => mockView(board), [board]);
  const activeTarget = TARGETS.find((t) => t.id === target) ?? TARGETS[0]!;

  const nudge = useCallback(
    (delta: number) => {
      setLayout((prev) => {
        const next = { ...prev };
        const v = Math.round((prev[target] + delta) * 100) / 100;
        next[target] = Math.min(activeTarget.max, Math.max(activeTarget.min, v));
        return next;
      });
    },
    [activeTarget.max, activeTarget.min, target],
  );

  const copyJson = async () => {
    const text = JSON.stringify(layout, null, 2);
    await navigator.clipboard.writeText(text);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  if (previewGame) {
    return (
      <div className="app-night-page min-h-dvh">
        <div className="flex flex-wrap items-center gap-2 p-3">
          <Button type="button" variant="secondary" onClick={() => setPreviewGame(false)}>
            ← กลับแล็บ
          </Button>
          <Link to="/" className="text-sm underline">
            หน้าแรก
          </Link>
        </div>
        <CarcassonneGame
          gameState={view}
          myId="p1"
          sendAction={() => undefined}
          onLeave={() => undefined}
          layout={layout}
        />
      </div>
    );
  }

  return (
    <div className="cc-demo app-night-page min-h-dvh p-4 text-[var(--text-primary)]">
      <div className="mx-auto flex max-w-5xl flex-col gap-4">
        <header className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="m-0 font-display text-2xl font-extrabold">Carcassonne layout lab</h1>
            <p className="m-0 text-sm text-[var(--text-muted)]">
              ปรับ % แล้ว Copy JSON ไปวางใน <code>boardLayout.ts</code>
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="secondary" onClick={() => setPreviewGame(true)}>
              ตัวอย่างเกม
            </Button>
            <Button type="button" onClick={() => void copyJson()}>
              {copied ? 'คัดลอกแล้ว' : 'Copy JSON'}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setLayout(structuredClone(DEFAULT_CARCASSONNE_LAYOUT))}
            >
              Reset
            </Button>
            <Link to="/" className="self-center text-sm underline">
              หน้าแรก
            </Link>
          </div>
        </header>

        <div className="flex flex-wrap gap-2">
          {TARGETS.map((t) => (
            <Button
              key={t.id}
              type="button"
              variant={target === t.id ? 'primary' : 'secondary'}
              onClick={() => setTarget(t.id)}
            >
              {t.label}
            </Button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" variant="secondary" onClick={() => nudge(-activeTarget.step)}>
            −
          </Button>
          <Slider
            className="min-w-[12rem] flex-1"
            label={activeTarget.label}
            valueLabel={`${layout[target]}`}
            min={activeTarget.min}
            max={activeTarget.max}
            step={activeTarget.step}
            value={layout[target]}
            onChange={(e) =>
              setLayout((prev) => ({
                ...prev,
                [target]: Number(e.target.value),
              }))
            }
          />
          <Button type="button" variant="secondary" onClick={() => nudge(activeTarget.step)}>
            +
          </Button>
          <span className="tabular-nums text-sm">{layout[target]}</span>
        </div>

        <CarcassonneBoard
          board={board}
          layout={layout}
          legalPlacements={view.legalTilePlacements}
          interactive
          lastPlacedTileId="tile-5"
          meepleSlots={[
            { kind: 'city', featureIndex: 0, farmer: false },
            { kind: 'city', featureIndex: 1, farmer: false },
            { kind: 'field', featureIndex: 0, farmer: true },
          ]}
          preview={{ x: 0, y: 1, rotation: 1, letter: 'U', artKey: 'road-straight-01' }}
        />

        <pre className="overflow-auto rounded-md bg-black/30 p-3 text-xs">
          {JSON.stringify(layout, null, 2)}
        </pre>
      </div>
    </div>
  );
}
