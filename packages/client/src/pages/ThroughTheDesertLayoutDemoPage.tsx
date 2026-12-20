import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  TTD_BOARD_DAY,
  TTD_BOARD_NIGHT,
  TTD_CAMEL_COLOURS,
  ttdHexesForSide,
  ttdIsInPlay,
  type TtdBoardSide,
  type TtdCamelColour,
  type TtdRiderColour,
} from 'shared';
import { Button, Slider } from '../components/ui';
import {
  DEFAULT_THROUGH_THE_DESERT_LAYOUT,
  layoutForBoardSide,
  type ThroughTheDesertBoardLayout,
  type TtdBoardTheme,
} from '../games/through-the-desert/boardLayout';
import {
  ThroughTheDesertBoard,
  type TtdBoardHex,
} from '../games/through-the-desert/components/ThroughTheDesertBoard';
import '../games/through-the-desert/through-the-desert.css';

type ScalarField = keyof Pick<
  ThroughTheDesertBoardLayout,
  | 'columnSpacing'
  | 'rowSpacing'
  | 'latticeOriginX'
  | 'latticeOriginY'
  | 'hexWidth'
  | 'hexHeight'
  | 'camelSize'
  | 'oasisSize'
  | 'waterSize'
>;

const STORAGE_KEY = 'ttd.layout-lab';

const FRAME_SLIDERS: ReadonlyArray<{
  id: ScalarField;
  label: string;
  min: number;
  max: number;
  step: number;
}> = [
  { id: 'hexWidth', label: 'ความกว้างกรอบ hex (px)', min: 40, max: 180, step: 0.05 },
  { id: 'hexHeight', label: 'ความสูงกรอบ hex (px)', min: 40, max: 180, step: 0.05 },
  { id: 'latticeOriginX', label: 'จุดเริ่มกริด X (px)', min: 0, max: 400, step: 0.5 },
  { id: 'latticeOriginY', label: 'จุดเริ่มกริด Y (px)', min: 0, max: 400, step: 0.5 },
  { id: 'columnSpacing', label: 'ระยะคอลัมน์ (px)', min: 40, max: 140, step: 0.05 },
  { id: 'rowSpacing', label: 'ระยะแถว (px)', min: 40, max: 160, step: 0.05 },
];

const TOKEN_SLIDERS: ReadonlyArray<{
  id: ScalarField;
  label: string;
  min: number;
  max: number;
  step: number;
}> = [
  { id: 'camelSize', label: 'ขนาดอูฐ % ของ hex', min: 40, max: 120, step: 1 },
  { id: 'oasisSize', label: 'ขนาดโอเอซิส % ของ hex', min: 40, max: 120, step: 1 },
  { id: 'waterSize', label: 'ขนาดน้ำ % ของ hex', min: 20, max: 140, step: 1 },
];

const SLIDERS = [...FRAME_SLIDERS, ...TOKEN_SLIDERS];

function round(n: number): number {
  return Math.round(n * 1000) / 1000;
}

function readStoredLayout(): ThroughTheDesertBoardLayout | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ThroughTheDesertBoardLayout>;
    if (parsed.boardTheme !== 'day' && parsed.boardTheme !== 'night') return null;
    const base = layoutForBoardSide(parsed.boardTheme === 'night' ? 'night' : 'day');
    return { ...base, ...parsed, boardTheme: parsed.boardTheme };
  } catch {
    return null;
  }
}

function demoHexes(side: TtdBoardSide, smallMap: boolean): TtdBoardHex[] {
  const staticHexes = ttdHexesForSide(side);
  const opts = { smallMap, side } as const;
  const oasisIds = new Set(
    staticHexes.filter((h) => h.terrain === 'oasis_pool' && ttdIsInPlay(h, opts)).map((h) => h.id),
  );
  const camels = TTD_CAMEL_COLOURS;

  return staticHexes.map((meta, i) => {
    const inPlay = ttdIsInPlay(meta, opts);
    const hasOasis = inPlay && oasisIds.has(meta.id);
    const waterPresent = inPlay && meta.terrain === 'water_hole';
    let piece: TtdBoardHex['piece'] = null;
    if (inPlay && meta.terrain === 'desert' && i % 41 === 0) {
      const colour = camels[i % camels.length] as TtdCamelColour;
      piece = { playerId: `p${(i % 3) + 1}`, colour, isLeader: i % 82 === 0 };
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
  const [target, setTarget] = useState<ScalarField>('hexWidth');
  const [showLabels, setShowLabels] = useState(true);
  const [showOutlines, setShowOutlines] = useState(true);
  const [smallMap, setSmallMap] = useState(false);
  const [copied, setCopied] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const stored = readStoredLayout();
    if (stored) setLayout(stored);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(layout));
  }, [hydrated, layout]);

  const boardSide: TtdBoardSide = layout.boardTheme === 'night' ? 'night' : 'day';
  const active = SLIDERS.find((s) => s.id === target) ?? SLIDERS[0]!;
  const hexes = useMemo(() => demoHexes(boardSide, smallMap), [boardSide, smallMap]);
  const riderByPlayer: Record<string, TtdRiderColour> = {
    p1: 'blue',
    p2: 'orange',
    p3: 'pink',
  };

  const applySide = (theme: TtdBoardTheme) => {
    const next = layoutForBoardSide(theme === 'night' ? 'night' : 'day');
    setLayout((prev) => ({
      ...next,
      showBoardImage: prev.showBoardImage,
      camelSize: prev.camelSize,
      oasisSize: prev.oasisSize,
      waterSize: prev.waterSize,
      boardTheme: theme,
    }));
  };

  const copyJson = async () => {
    const metrics = boardSide === 'night' ? TTD_BOARD_NIGHT : TTD_BOARD_DAY;
    const payload = {
      imageWidth: layout.imageWidth,
      imageHeight: layout.imageHeight,
      columnSpacing: round(layout.columnSpacing),
      rowSpacing: round(layout.rowSpacing),
      latticeOriginX: round(layout.latticeOriginX),
      latticeOriginY: round(layout.latticeOriginY),
      shiftedParity: layout.shiftedParity,
      hexWidth: round(layout.hexWidth),
      hexHeight: round(layout.hexHeight),
      orientation: layout.orientation,
      showBoardImage: layout.showBoardImage,
      boardTheme: layout.boardTheme,
      camelSize: round(layout.camelSize),
      oasisSize: round(layout.oasisSize),
      waterSize: round(layout.waterSize),
      note: `Paste metrics into TTD_BOARD_${boardSide.toUpperCase()} (${metrics.hexes.length} hexes). Feature coords live in board-features.ts.`,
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
            · /dev/through-the-desert-layout · feature coords in board-features.ts · check odd-col
            palms vs printed pools
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <Link to="/dev/through-the-desert-hexes" className="underline opacity-80">
            hex remove lab
          </Link>
          <Link to="/" className="underline opacity-80">
            กลับโฮม
          </Link>
        </div>
      </header>

      <div className="flex flex-col gap-4 lg:flex-row">
        <div className="min-w-0 flex-1">
          <ThroughTheDesertBoard
            layout={layout}
            boardSide={boardSide}
            smallMap={smallMap}
            hexes={hexes}
            riderByPlayer={riderByPlayer}
            showLabels={showLabels}
            showHexOutlines={showOutlines}
            legalHexIds={hexes
              .filter((h) => h.waterPresent)
              .slice(0, 8)
              .map((h) => h.id)}
          />
        </div>

        <aside className="ttd-layout-demo__controls card w-full lg:w-80">
          <p className="m-0 text-sm">
            ปรับกรอบ hex ให้ทับเส้นบนแผนที่ แล้วกด Copy JSON ส่งค่ากลับมาได้
            ค่าที่ปรับถูกเก็บในเบราว์เซอร์นี้
          </p>

          <label className="flex flex-col gap-1 text-sm">
            เมนูปรับกรอบ hex
            <select
              className="rounded border border-[var(--border)] bg-transparent px-2 py-1"
              value={FRAME_SLIDERS.some((s) => s.id === target) ? target : 'hexWidth'}
              onChange={(e) => setTarget(e.target.value as ScalarField)}
            >
              {FRAME_SLIDERS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-sm">
            เมนูขนาดโทเคน
            <select
              className="rounded border border-[var(--border)] bg-transparent px-2 py-1"
              value={TOKEN_SLIDERS.some((s) => s.id === target) ? target : 'camelSize'}
              onChange={(e) => setTarget(e.target.value as ScalarField)}
            >
              {TOKEN_SLIDERS.map((s) => (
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
            Board side / theme
            <select
              className="rounded border border-[var(--border)] bg-transparent px-2 py-1"
              value={layout.boardTheme}
              onChange={(e) => applySide(e.target.value as TtdBoardTheme)}
            >
              <option value="day">day (mountain / printed default)</option>
              <option value="night">night</option>
            </select>
          </label>

          <p className="m-0 text-xs opacity-70">
            shiftedParity: <code>{layout.shiftedParity}</code> · hexes:{' '}
            {boardSide === 'night' ? TTD_BOARD_NIGHT.hexes.length : TTD_BOARD_DAY.hexes.length}
          </p>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={layout.showBoardImage}
              onChange={(e) => setLayout((prev) => ({ ...prev, showBoardImage: e.target.checked }))}
            />
            showBoardImage
          </label>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={smallMap}
              onChange={(e) => setSmallMap(e.target.checked)}
            />
            smallMap (2–3p shade)
          </label>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={showLabels}
              onChange={(e) => setShowLabels(e.target.checked)}
            />
            show col,row labels
          </label>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={showOutlines}
              onChange={(e) => setShowOutlines(e.target.checked)}
            />
            แสดงเส้นกรอบ hex
          </label>

          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={() => void copyJson()}>
              {copied ? 'คัดลอกแล้ว' : 'Copy JSON'}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                window.localStorage.removeItem(STORAGE_KEY);
                setLayout(structuredClone(layoutForBoardSide(boardSide)));
              }}
            >
              Reset
            </Button>
          </div>
        </aside>
      </div>
    </div>
  );
}
