import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { SOLSTIS_TITLE, type SolstisLandTileId, type SolstisPanoramaCell } from 'shared';
import { Button, Slider } from '../components/ui';
import {
  solstisCover,
  solstisImgOnError,
  solstisLandBack,
  solstisLandLabel,
  solstisRainbowUrl,
  solstisSpiritBack,
  solstisSpiritsReference,
} from '../games/solstis/art';
import { DEFAULT_SOLSTIS_LAYOUT, type SolstisBoardLayout } from '../games/solstis/boardLayout';
import { SolstisPanorama } from '../games/solstis/components/SolstisPanorama';
import { SolstisPile } from '../games/solstis/components/SolstisPile';
import { SolstisSpiritCard } from '../games/solstis/components/SolstisSpiritCard';
import { SolstisTile } from '../games/solstis/components/SolstisTile';

type EditTarget = keyof SolstisBoardLayout;

const TARGETS: { id: EditTarget; label: string; min: number; max: number; step: number }[] = [
  { id: 'tileWidthRem', label: 'Filled panorama tile (rem)', min: 2.5, max: 7, step: 0.05 },
  { id: 'emptyTileWidthRem', label: 'Empty panorama slot (rem)', min: 1, max: 5, step: 0.05 },
  { id: 'tileGapRem', label: 'Tile gap (rem)', min: 0, max: 0.5, step: 0.025 },
  { id: 'panoramaPadRem', label: 'Panorama pad (rem)', min: 0.1, max: 1.5, step: 0.05 },
  { id: 'spiritSizeRem', label: 'Spirit size (rem)', min: 1.5, max: 4.5, step: 0.1 },
  { id: 'displayTileWidthRem', label: 'Display tile max (rem)', min: 4, max: 12, step: 0.1 },
  { id: 'pileWidthRem', label: 'Pile width (rem)', min: 3, max: 8, step: 0.1 },
];

const DEMO_PANORAMA: Record<string, SolstisPanoramaCell> = {
  '6-4': { kind: 'land', tileId: 'land-6-4' },
  '6-5': { kind: 'land', tileId: 'land-6-5' },
  '5-4': { kind: 'land', tileId: 'land-5-4' },
  '5-5': { kind: 'rainbow' },
  '1-4': { kind: 'land', tileId: 'land-1-4' },
  '1-5': { kind: 'land', tileId: 'land-1-5' },
  '1-6': { kind: 'land', tileId: 'land-1-6' },
  '1-7': { kind: 'land', tileId: 'land-1-7' },
  '3-2': { kind: 'land', tileId: 'land-3-2' },
};

const DEMO_DISPLAY: SolstisLandTileId[] = [
  'land-6-9',
  'land-5-8',
  'land-4-9',
  'land-3-4',
  'land-2-6',
  'land-1-7',
];

export function SolstisLayoutDemoPage() {
  const [layout, setLayout] = useState<SolstisBoardLayout>({ ...DEFAULT_SOLSTIS_LAYOUT });
  const [copied, setCopied] = useState(false);

  const setField = useCallback((id: EditTarget, value: number) => {
    setLayout((prev) => ({ ...prev, [id]: value }));
  }, []);

  const copyJson = async () => {
    const text = JSON.stringify(layout, null, 2);
    await navigator.clipboard.writeText(text);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="app-night-page min-h-dvh min-w-0 overflow-x-clip p-4 text-[var(--text-primary)]">
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <Link to="/" className="underline">
          ← หน้าแรก
        </Link>
        <h1 className="text-lg font-semibold">{SOLSTIS_TITLE} layout lab</h1>
        <span className="text-sm text-[var(--text-muted)]">· /dev/solstis-layout</span>
        <Button type="button" size="sm" onClick={() => void copyJson()}>
          {copied ? 'คัดลอกแล้ว' : 'Copy JSON'}
        </Button>
      </div>

      <div className="mb-4 flex min-w-0 flex-wrap items-start gap-4">
        <img
          src={solstisCover()}
          alt="Solstis cover"
          className="h-28 w-auto rounded-md shadow"
          onError={solstisImgOnError}
        />
        <img
          src={solstisSpiritsReference()}
          alt="Spirits reference"
          className="h-28 w-auto rounded-md shadow"
          onError={solstisImgOnError}
        />
      </div>

      <div className="grid min-w-0 gap-4 lg:grid-cols-[280px_1fr]">
        <div className="card min-w-0 space-y-3 p-3">
          {TARGETS.map((t) => (
            <Slider
              key={t.id}
              label={t.label}
              min={t.min}
              max={t.max}
              step={t.step}
              value={layout[t.id]}
              valueLabel={String(layout[t.id])}
              onChange={(e) => setField(t.id, Number(e.target.value))}
            />
          ))}
          <p className="text-xs text-[var(--text-muted)]">
            Gap 0 เพื่อให้ไฟครึ่งซีก land-1-5 / land-1-6 ชนกันพอดี · แถวแสดง: มือถือเลื่อนแนวนอน /
            แท็บเล็ต 3 คอลัมน์ / เดสก์ท็อป 6 คอลัมน์
          </p>
        </div>

        <div className="min-w-0 space-y-4">
          <div className="card space-y-3 p-3 sm:p-4">
            <h2 className="text-sm font-semibold">กอง (ตัวอย่าง)</h2>
            <div className="flex flex-nowrap items-end gap-2 overflow-x-auto sm:gap-5">
              <SolstisPile
                kind="land"
                count={30}
                backUrl={solstisLandBack()}
                label="กองทิวทัศน์"
                widthRem={layout.pileWidthRem}
              />
              <SolstisPile
                kind="spirit"
                count={14}
                backUrl={solstisSpiritBack()}
                label="กองวิญญาณ"
                widthRem={layout.pileWidthRem}
              />
              <SolstisPile
                kind="rainbow"
                count={12}
                backUrl={solstisRainbowUrl()}
                label="สายรุ้ง"
                widthRem={layout.pileWidthRem}
              />
            </div>
          </div>

          <div className="card min-w-0 space-y-3 p-3 sm:p-4">
            <h2 className="text-sm font-semibold">แถวแสดง (ตัวอย่าง)</h2>
            <div className="-mx-1 flex gap-3 overflow-x-auto overscroll-x-contain px-1 pb-3 md:mx-0 md:grid md:grid-cols-3 md:gap-3 md:overflow-visible md:px-0 md:pb-0 lg:grid-cols-6">
              {DEMO_DISPLAY.map((tileId) => (
                <div
                  key={tileId}
                  className="relative w-[8.5rem] shrink-0 sm:w-[9rem] md:mx-auto md:w-full md:min-w-0"
                  style={{ maxWidth: `${layout.displayTileWidthRem}rem` }}
                >
                  <div className="relative">
                    <SolstisTile tileId={tileId} onZoom={() => undefined} />
                    <span className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] bg-black/60 px-1 py-1 text-center text-[0.7rem] font-medium leading-tight text-white sm:text-xs">
                      {solstisLandLabel(tileId)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card space-y-3 p-3 sm:p-4">
            <h2 className="text-sm font-semibold">วิญญาณ (ตัวอย่าง)</h2>
            <div className="flex flex-wrap gap-3">
              <SolstisSpiritCard spiritId="butterfly" showEffect widthRem={7} />
              <SolstisSpiritCard spiritId="deer" showEffect widthRem={7} />
            </div>
          </div>

          <SolstisPanorama
            className="min-w-0"
            title="ตัวอย่างพาโนรามา (รวมไฟครึ่งซีกม่วง 5–6)"
            panorama={DEMO_PANORAMA}
            placedSpirits={[{ spiritId: 'butterfly', squareKey: 'sq-5-4' }]}
            layout={layout}
          />
        </div>
      </div>
    </div>
  );
}
