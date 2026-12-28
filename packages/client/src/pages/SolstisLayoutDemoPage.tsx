import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { SOLSTIS_TITLE, type SolstisPanoramaCell } from 'shared';
import { Button, Slider } from '../components/ui';
import { solstisCover, solstisImgOnError, solstisSpiritsReference } from '../games/solstis/art';
import { DEFAULT_SOLSTIS_LAYOUT, type SolstisBoardLayout } from '../games/solstis/boardLayout';
import { SolstisPanorama } from '../games/solstis/components/SolstisPanorama';

type EditTarget = keyof SolstisBoardLayout;

const TARGETS: { id: EditTarget; label: string; min: number; max: number; step: number }[] = [
  { id: 'tileWidthRem', label: 'Tile width (rem)', min: 2, max: 5, step: 0.05 },
  { id: 'tileGapRem', label: 'Tile gap (rem)', min: 0, max: 0.5, step: 0.025 },
  { id: 'panoramaPadRem', label: 'Panorama pad (rem)', min: 0.1, max: 1.5, step: 0.05 },
  { id: 'spiritSizeRem', label: 'Spirit size (rem)', min: 1, max: 3, step: 0.1 },
  { id: 'displayTileWidthRem', label: 'Display tile (rem)', min: 2, max: 5, step: 0.05 },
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
            Gap 0 เพื่อให้ไฟครึ่งซีก land-1-5 / land-1-6 ชนกันพอดี
          </p>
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
  );
}
