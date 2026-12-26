import { useCallback, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { SIX_NIMMT_TITLE } from 'shared';
import { Button, Slider } from '../components/ui';
import { DEFAULT_SIX_NIMMT_LAYOUT, type SixNimmtBoardLayout } from '../games/6-nimmt/boardLayout';
import { SixNimmtCard } from '../games/6-nimmt/SixNimmtCard';
import { SIX_NIMMT_TABLE_BG } from '../games/6-nimmt/art';
import { cn } from '../utils/cn';
import '../games/6-nimmt/six-nimmt.css';

type EditTarget = keyof SixNimmtBoardLayout;

const TARGETS: { id: EditTarget; label: string; min: number; max: number; step: number }[] = [
  { id: 'cardWidthRem', label: 'Max card width (rem)', min: 3.2, max: 8, step: 0.05 },
  { id: 'rowGapRem', label: 'Row gap (rem)', min: 0.2, max: 1.4, step: 0.05 },
  { id: 'slotGapRem', label: 'Slot gap (rem)', min: 0.1, max: 0.8, step: 0.02 },
  { id: 'tablePadRem', label: 'Table pad (rem)', min: 0.25, max: 2, step: 0.05 },
];

const DEMO_ROWS: number[][] = [[3, 12, 18, 24, 31], [7, 19], [40, 55, 66, 77], [90]];

export function SixNimmtLayoutDemoPage() {
  const [layout, setLayout] = useState<SixNimmtBoardLayout>({ ...DEFAULT_SIX_NIMMT_LAYOUT });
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

  const tableStyle = {
    backgroundImage: `linear-gradient(180deg, rgba(12,18,12,0.55), rgba(12,18,12,0.72)), url(${SIX_NIMMT_TABLE_BG})`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    padding: `${layout.tablePadRem}rem`,
    ['--sn-table-pad' as string]: `${layout.tablePadRem}rem`,
    ['--sn-card-max' as string]: `${layout.cardWidthRem}rem`,
    ['--sn-row-gap' as string]: `${layout.rowGapRem}rem`,
    ['--sn-slot-gap' as string]: `${layout.slotGapRem}rem`,
  } as CSSProperties;

  return (
    <div className="sn-page app-night-page min-h-dvh p-4 text-[var(--text-primary)]">
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <Link to="/" className="underline">
          ← หน้าแรก
        </Link>
        <h1 className="text-lg font-semibold">{SIX_NIMMT_TITLE} layout lab</h1>
        <span className="text-sm text-[var(--text-muted)]">· /dev/6-nimmt-layout</span>
        <Button type="button" size="sm" onClick={() => void copyJson()}>
          {copied ? 'คัดลอกแล้ว' : 'Copy JSON'}
        </Button>
      </div>

      <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
        <div className="card space-y-3 p-3">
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
        </div>

        <div data-sn-table className="sn-table card overflow-hidden" style={tableStyle}>
          <div className="sn-rows" style={{ gap: `${layout.rowGapRem}rem` }}>
            {DEMO_ROWS.map((row, rowIndex) => (
              <div key={rowIndex} className="sn-row">
                <span className="sn-row__label">{rowIndex + 1}</span>
                <div className="sn-row__slots" style={{ gap: `${layout.slotGapRem}rem` }}>
                  {Array.from({ length: 5 }, (_, slot) => {
                    const card = row[slot];
                    return (
                      <div key={slot} className={cn('sn-slot', card != null && 'sn-slot--filled')}>
                        {card != null ? <SixNimmtCard value={card} /> : null}
                      </div>
                    );
                  })}
                  <div className={cn('sn-slot', row.length >= 5 && 'sn-slot--danger')} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
