import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { CASTLE_COMBO_CARD_DEFS, CASTLE_COMBO_TITLE } from 'shared';
import { Button, Slider } from '../components/ui';
import {
  DEFAULT_CASTLE_COMBO_LAYOUT,
  type CastleComboBoardLayout,
} from '../games/castle-combo/boardLayout';
import { ccCardUrl, ccImgOnError, ccTokenUrl } from '../games/castle-combo/art';

type EditTarget = keyof CastleComboBoardLayout;

const TARGETS: { id: EditTarget; label: string; min: number; max: number; step: number }[] = [
  { id: 'cardWidthRem', label: 'Card width (rem)', min: 2.4, max: 7, step: 0.05 },
  { id: 'marketGapRem', label: 'Market gap (rem)', min: 0.2, max: 1.5, step: 0.05 },
  { id: 'tableauGapRem', label: 'Tableau gap (rem)', min: 0.15, max: 1.2, step: 0.05 },
  { id: 'messengerSizeRem', label: 'Messenger size (rem)', min: 1.2, max: 4, step: 0.1 },
  { id: 'tablePadRem', label: 'Table pad (rem)', min: 0.25, max: 2, step: 0.05 },
];

export function CastleComboLayoutDemoPage() {
  const [layout, setLayout] = useState<CastleComboBoardLayout>({ ...DEFAULT_CASTLE_COMBO_LAYOUT });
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

  const samples = CASTLE_COMBO_CARD_DEFS.slice(0, 3);

  return (
    <div className="app-night-page min-h-dvh p-4 text-[var(--text-primary)]">
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <Link to="/" className="underline">
          ← หน้าแรก
        </Link>
        <h1 className="text-lg font-semibold">{CASTLE_COMBO_TITLE} layout lab</h1>
        <span className="text-sm text-[var(--text-muted)]">· /dev/castle-combo-layout</span>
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

        <div className="card space-y-4 p-3" style={{ padding: `${layout.tablePadRem}rem` }}>
          <div className="flex flex-wrap items-end" style={{ gap: `${layout.marketGapRem}rem` }}>
            <img
              src={ccTokenUrl('messenger')}
              alt="Messenger"
              className="object-contain"
              style={{
                width: `${layout.messengerSizeRem}rem`,
                height: `${layout.messengerSizeRem}rem`,
              }}
              onError={ccImgOnError}
            />
            {samples.map((def) => (
              <img
                key={def.id}
                src={ccCardUrl(def.id)}
                alt={def.nameTh}
                className="rounded-md shadow-sm"
                style={{ width: `${layout.cardWidthRem}rem` }}
                onError={ccImgOnError}
              />
            ))}
          </div>
          <div className="grid w-fit grid-cols-3" style={{ gap: `${layout.tableauGapRem}rem` }}>
            {CASTLE_COMBO_CARD_DEFS.slice(39, 48).map((def) => (
              <img
                key={def.id}
                src={ccCardUrl(def.id)}
                alt={def.nameTh}
                className="rounded-md"
                style={{ width: `${layout.cardWidthRem}rem` }}
                onError={ccImgOnError}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
