import { useCallback, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  emptyKingdom,
  placeDominoOnKingdom,
  type KingdominoKingdom,
  type KingdominoOrientation,
  type KingdominoPlayerView,
} from 'shared';
import { Button, Slider } from '../components/ui';
import {
  DEFAULT_KINGDOMINO_LAYOUT,
  type KingdominoBoardLayout,
} from '../games/kingdomino/boardLayout';
import { KingdominoDraftLine } from '../games/kingdomino/components/KingdominoDraftLine';
import { KingdominoKingdomGrid } from '../games/kingdomino/components/KingdominoKingdomGrid';
import { KingdominoGame } from '../games/kingdomino/KingdominoGame';
import mockViews from '../games/kingdomino/dev/mock-views.json';
import '../games/kingdomino/kingdomino.css';

type EditTarget = 'cellSize' | 'gap' | 'pad';
type PreviewKey = 'normal2p' | 'duel' | 'four' | 'over';

const TARGETS: { id: EditTarget; label: string; min: number; max: number }[] = [
  { id: 'cellSize', label: 'Cell size %', min: 8, max: 22 },
  { id: 'gap', label: 'Gap %', min: 0, max: 3 },
  { id: 'pad', label: 'Pad %', min: 0, max: 12 },
];

const PREVIEW_TABS: { id: PreviewKey | 'lab'; label: string }[] = [
  { id: 'lab', label: 'Layout lab' },
  { id: 'normal2p', label: '2p Normal' },
  { id: 'duel', label: 'Mighty Duel 7×7' },
  { id: 'four', label: '4p' },
  { id: 'over', label: 'Final scoring' },
];

function demoKingdom(): KingdominoKingdom {
  let k = emptyKingdom();
  k = placeDominoOnKingdom(k, 1, 1, 0, 0);
  k = placeDominoOnKingdom(k, 13, 0, 1, 90);
  k = placeDominoOnKingdom(k, 19, -1, 0, 180);
  return k;
}

export function KingdominoLayoutDemoPage() {
  const [params, setParams] = useSearchParams();
  const previewParam = params.get('preview');
  const mode: PreviewKey | 'lab' =
    previewParam === 'normal2p' ||
    previewParam === 'duel' ||
    previewParam === 'four' ||
    previewParam === 'over'
      ? previewParam
      : 'lab';

  const [layout, setLayout] = useState<KingdominoBoardLayout>(() =>
    structuredClone(DEFAULT_KINGDOMINO_LAYOUT),
  );
  const [target, setTarget] = useState<EditTarget>('cellSize');
  const [copied, setCopied] = useState(false);
  const [gridSize, setGridSize] = useState<5 | 7>(5);
  const [orientation, setOrientation] = useState<KingdominoOrientation>(0);
  const kingdom = useMemo(() => demoKingdom(), []);
  const activeTarget = TARGETS.find((t) => t.id === target) ?? TARGETS[0]!;

  const setMode = (id: PreviewKey | 'lab') => {
    const next = new URLSearchParams(params);
    if (id === 'lab') next.delete('preview');
    else next.set('preview', id);
    setParams(next, { replace: true });
  };

  const nudge = useCallback(
    (delta: number) => {
      setLayout((prev) => {
        const next = { ...prev };
        const v = Math.round((prev[target] + delta) * 10) / 10;
        next[target] = Math.min(activeTarget.max, Math.max(activeTarget.min, v));
        return next;
      });
    },
    [target, activeTarget.max, activeTarget.min],
  );

  const copyJson = async () => {
    const text = JSON.stringify(layout, null, 2);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      /* ignore */
    }
  };

  const legalDemo = [
    { x: 2, y: 0, orientation },
    { x: 0, y: 2, orientation: 90 as const },
  ];

  if (mode !== 'lab') {
    const view = (mockViews as unknown as Record<PreviewKey, KingdominoPlayerView>)[mode];
    return (
      <div className="kd-demo-preview">
        <div className="sticky top-0 z-50 flex flex-wrap gap-2 border-b border-rule bg-paper-2 px-3 py-2">
          {PREVIEW_TABS.map((t) => (
            <Button
              key={t.id}
              type="button"
              size="sm"
              variant={mode === t.id ? 'primary' : 'secondary'}
              onClick={() => setMode(t.id)}
            >
              {t.label}
            </Button>
          ))}
        </div>
        <KingdominoGame
          gameState={view}
          myId="p0"
          sendAction={() => undefined}
          onLeave={() => undefined}
          onRestart={() => undefined}
        />
      </div>
    );
  }

  return (
    <div className="page app-night-page kd-demo min-h-dvh px-4 py-6">
      <div className="mx-auto flex max-w-5xl flex-col gap-4">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="m-0 text-xs opacity-70">
              <Link to="/">← หน้าแรก</Link>
            </p>
            <h1 className="m-0 font-display text-2xl font-extrabold">Kingdomino layout lab</h1>
            <p className="m-0 text-sm opacity-70">
              ปรับ % ของกริดอาณาจักร · Copy JSON กลับไป boardLayout.ts
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {PREVIEW_TABS.map((t) => (
              <Button
                key={t.id}
                type="button"
                size="sm"
                variant={mode === t.id ? 'primary' : 'secondary'}
                onClick={() => setMode(t.id)}
              >
                {t.label}
              </Button>
            ))}
            <Button
              type="button"
              variant="secondary"
              onClick={() => setLayout(structuredClone(DEFAULT_KINGDOMINO_LAYOUT))}
            >
              Reset
            </Button>
            <Button type="button" onClick={() => void copyJson()}>
              {copied ? 'คัดลอกแล้ว' : 'Copy JSON'}
            </Button>
          </div>
        </header>

        <section className="card space-y-3 p-4">
          <div className="flex flex-wrap gap-2">
            {TARGETS.map((t) => (
              <Button
                key={t.id}
                type="button"
                size="sm"
                variant={target === t.id ? 'primary' : 'secondary'}
                onClick={() => setTarget(t.id)}
              >
                {t.label}
              </Button>
            ))}
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => setGridSize((g) => (g === 5 ? 7 : 5))}
            >
              Grid {gridSize}×{gridSize}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => setOrientation((o) => ((o + 90) % 360) as KingdominoOrientation)}
            >
              Preview rot {orientation}°
            </Button>
          </div>
          <div className="flex items-center gap-3">
            <Button type="button" size="sm" variant="ghost" onClick={() => nudge(-0.5)}>
              −
            </Button>
            <Slider
              className="min-w-0 flex-1"
              label={activeTarget.label}
              valueLabel={`${layout[target]}%`}
              hint={`${activeTarget.min} – ${activeTarget.max}`}
              min={activeTarget.min}
              max={activeTarget.max}
              step={0.1}
              value={layout[target]}
              onChange={(e) =>
                setLayout((prev) => ({
                  ...prev,
                  [target]: Math.round(Number(e.target.value) * 10) / 10,
                }))
              }
            />
            <Button type="button" size="sm" variant="ghost" onClick={() => nudge(0.5)}>
              +
            </Button>
          </div>
          <pre className="m-0 overflow-auto rounded-card bg-paper-3 p-3 text-xs">
            {JSON.stringify(layout, null, 2)}
          </pre>
        </section>

        <div className="grid gap-4 md:grid-cols-2">
          <KingdominoKingdomGrid
            playerId="demo"
            name="อาณาจักรตัวอย่าง"
            color="pink"
            kingdom={kingdom}
            gridSize={gridSize}
            layout={layout}
            highlightMine
            interactive
            legalPlacements={legalDemo}
            pendingDominoNumber={7}
            preview={{ x: 2, y: 0, orientation }}
          />
          <KingdominoDraftLine
            title="แถวตัวอย่าง"
            line={[
              { dominoNumber: 1, kingId: 'k1' },
              { dominoNumber: 19, kingId: null },
              { dominoNumber: 36, kingId: 'k2' },
              { dominoNumber: 48, kingId: null },
            ]}
            kings={[
              { id: 'k1', playerId: 'a', color: 'pink', seatIndex: 0 },
              { id: 'k2', playerId: 'b', color: 'blue', seatIndex: 0 },
            ]}
            interactive
            onPick={() => undefined}
          />
        </div>
      </div>
    </div>
  );
}
