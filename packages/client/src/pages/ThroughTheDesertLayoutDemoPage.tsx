import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { TTD_CAMEL_COLOURS, TTD_HEXES, type TtdCamelColour, type TtdRiderColour } from 'shared';
import { Button, Slider } from '../components/ui';
import {
  DEFAULT_THROUGH_THE_DESERT_LAYOUT,
  type ThroughTheDesertBoardLayout,
  type TtdBoardTheme,
  type TtdHexOrientation,
} from '../games/through-the-desert/boardLayout';
import {
  ThroughTheDesertBoard,
  type TtdBoardHex,
} from '../games/through-the-desert/components/ThroughTheDesertBoard';
import '../games/through-the-desert/through-the-desert.css';

type ScalarField = keyof Pick<
  ThroughTheDesertBoardLayout,
  | 'hexSize'
  | 'originX'
  | 'originY'
  | 'colOffset'
  | 'rowOffset'
  | 'camelSize'
  | 'oasisSize'
  | 'waterSize'
>;

const SLIDERS: ReadonlyArray<{
  id: ScalarField;
  label: string;
  min: number;
  max: number;
  step: number;
}> = [
  { id: 'hexSize', label: 'Hex size %', min: 2, max: 10, step: 0.05 },
  { id: 'originX', label: 'Origin X %', min: 0, max: 100, step: 0.5 },
  { id: 'originY', label: 'Origin Y %', min: 0, max: 100, step: 0.5 },
  { id: 'colOffset', label: 'Col offset (hex)', min: -3, max: 3, step: 0.05 },
  { id: 'rowOffset', label: 'Row offset (hex)', min: -3, max: 3, step: 0.05 },
  { id: 'camelSize', label: 'Camel size % of hex', min: 40, max: 100, step: 1 },
  { id: 'oasisSize', label: 'Oasis size % of hex', min: 40, max: 100, step: 1 },
  { id: 'waterSize', label: 'Water size % of hex', min: 20, max: 80, step: 1 },
];

function round(n: number): number {
  return Math.round(n * 1000) / 1000;
}

function demoHexes(smallMap: boolean): TtdBoardHex[] {
  const oasisPools = TTD_HEXES.filter(
    (h) => h.terrain === 'oasis_pool' && (!smallMap || h.inSmallMap),
  ).slice(0, 5);
  const oasisIds = new Set(oasisPools.map((h) => h.id));
  const camels = TTD_CAMEL_COLOURS;

  return TTD_HEXES.map((meta, i) => {
    const out = smallMap && !meta.inSmallMap && meta.terrain !== 'mountain';
    const hasOasis = oasisIds.has(meta.id);
    const waterPresent =
      !out && !hasOasis && (meta.terrain === 'water_hole' || meta.terrain === 'oasis_pool');
    let piece: TtdBoardHex['piece'] = null;
    if (!out && meta.terrain === 'desert' && i % 37 === 0) {
      const colour = camels[i % camels.length] as TtdCamelColour;
      piece = { playerId: `p${(i % 3) + 1}`, colour, isLeader: i % 74 === 0 };
    }
    return {
      id: meta.id,
      waterPresent,
      waterToken: waterPresent ? (((i % 3) + 1) as 1 | 2 | 3) : null,
      hasOasis,
      enclosed: false,
      piece,
    };
  });
}

export function ThroughTheDesertLayoutDemoPage() {
  const [layout, setLayout] = useState(() => structuredClone(DEFAULT_THROUGH_THE_DESERT_LAYOUT));
  const [target, setTarget] = useState<ScalarField>('hexSize');
  const [smallMap, setSmallMap] = useState(false);
  const [showLabels, setShowLabels] = useState(false);
  const [copied, setCopied] = useState(false);

  const active = SLIDERS.find((s) => s.id === target) ?? SLIDERS[0]!;
  const hexes = useMemo(() => demoHexes(smallMap), [smallMap]);
  const riderByPlayer: Record<string, TtdRiderColour> = {
    p1: 'blue',
    p2: 'orange',
    p3: 'pink',
  };

  const copyJson = async () => {
    const payload = {
      hexSize: round(layout.hexSize),
      originX: round(layout.originX),
      originY: round(layout.originY),
      orientation: layout.orientation,
      colOffset: round(layout.colOffset),
      rowOffset: round(layout.rowOffset),
      showBoardImage: layout.showBoardImage,
      boardTheme: layout.boardTheme,
      camelSize: round(layout.camelSize),
      oasisSize: round(layout.oasisSize),
      waterSize: round(layout.waterSize),
    };
    await navigator.clipboard.writeText(`${JSON.stringify(payload, null, 2)}\n`);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="ttd-layout-demo app-night-page">
      <header className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="m-0 text-lg font-semibold">Through the Desert · layout lab</h1>
          <p className="m-0 text-xs opacity-70">
            · /dev/through-the-desert-layout · ค่าเริ่มต้นไม่โชว์รูปบอร์ดจนกว่าจะคาลิเบรต hex
          </p>
        </div>
        <Link to="/" className="text-sm underline opacity-80">
          กลับโฮม
        </Link>
      </header>

      <div className="flex flex-col gap-4 lg:flex-row">
        <div className="min-w-0 flex-1">
          <ThroughTheDesertBoard
            layout={layout}
            hexes={hexes}
            riderByPlayer={riderByPlayer}
            smallMap={smallMap}
            showWaterValues
            showLabels={showLabels}
            legalHexIds={hexes
              .filter((h) => h.waterPresent)
              .slice(0, 8)
              .map((h) => h.id)}
          />
        </div>

        <aside className="ttd-layout-demo__controls card w-full lg:w-80">
          <label className="flex flex-col gap-1 text-sm">
            ปรับค่า
            <select
              className="rounded border border-[var(--border)] bg-transparent px-2 py-1"
              value={target}
              onChange={(e) => setTarget(e.target.value as ScalarField)}
            >
              {SLIDERS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>

          <Slider
            label={active.label}
            valueLabel={String(round(layout[active.id]))}
            min={active.min}
            max={active.max}
            step={active.step}
            value={layout[active.id]}
            onChange={(e) => {
              const v = Number(e.target.value);
              setLayout((prev) => ({ ...prev, [active.id]: v }));
            }}
          />

          <label className="flex flex-col gap-1 text-sm">
            Orientation
            <select
              className="rounded border border-[var(--border)] bg-transparent px-2 py-1"
              value={layout.orientation}
              onChange={(e) =>
                setLayout((prev) => ({
                  ...prev,
                  orientation: e.target.value as TtdHexOrientation,
                }))
              }
            >
              <option value="pointy">pointy</option>
              <option value="flat">flat</option>
            </select>
          </label>

          <label className="flex flex-col gap-1 text-sm">
            Board theme
            <select
              className="rounded border border-[var(--border)] bg-transparent px-2 py-1"
              value={layout.boardTheme}
              onChange={(e) =>
                setLayout((prev) => ({
                  ...prev,
                  boardTheme: e.target.value as TtdBoardTheme,
                }))
              }
            >
              <option value="none">none (procedural)</option>
              <option value="day">day</option>
              <option value="night">night</option>
            </select>
          </label>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={layout.showBoardImage}
              onChange={(e) => setLayout((prev) => ({ ...prev, showBoardImage: e.target.checked }))}
            />
            showBoardImage (ปิดไว้จนกว่าจะได้ขนาดรูป + hex metrics)
          </label>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={smallMap}
              onChange={(e) => setSmallMap(e.target.checked)}
            />
            small map (2–3p)
          </label>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={showLabels}
              onChange={(e) => setShowLabels(e.target.checked)}
            />
            show hex ids
          </label>

          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={() => void copyJson()}>
              {copied ? 'คัดลอกแล้ว' : 'Copy JSON'}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setLayout(structuredClone(DEFAULT_THROUGH_THE_DESERT_LAYOUT))}
            >
              Reset
            </Button>
          </div>
        </aside>
      </div>
    </div>
  );
}
