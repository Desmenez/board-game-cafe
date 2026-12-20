import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { SEA_SALT_AND_PAPER_TITLE, SSAP_BASE_CARD_DEFS, type SsapCard } from 'shared';
import { Button, Slider } from '../components/ui';
import {
  DEFAULT_SSAP_LAYOUT,
  type SeaSaltAndPaperBoardLayout,
} from '../games/sea-salt-and-paper/boardLayout';
import {
  ssapCardAlt,
  ssapCardBack,
  ssapCardImage,
  ssapFallbackOnError,
  ssapTableBg,
} from '../games/sea-salt-and-paper/art';

type EditTarget = keyof SeaSaltAndPaperBoardLayout;

const TARGETS: { id: EditTarget; label: string; min: number; max: number; step: number }[] = [
  { id: 'cardWidthRem', label: 'Card width (rem)', min: 2.4, max: 7, step: 0.05 },
  { id: 'eventBannerMaxRem', label: 'Event banner max (rem)', min: 8, max: 20, step: 0.5 },
  { id: 'tablePadRem', label: 'Table pad (rem)', min: 0.25, max: 2, step: 0.05 },
  { id: 'discardGapRem', label: 'Discard gap (rem)', min: 0.25, max: 2, step: 0.05 },
  { id: 'duoStackOffsetRem', label: 'Duo stack offset (rem)', min: 0.2, max: 1.2, step: 0.05 },
];

function mockCard(artId: string): SsapCard {
  const def = SSAP_BASE_CARD_DEFS.find((d) => d.artId === artId)!;
  return {
    id: artId,
    artId,
    edition: def.edition,
    category: def.category,
    type: def.type,
    color: def.color,
  };
}

export function SeaSaltAndPaperLayoutDemoPage() {
  const [layout, setLayout] = useState<SeaSaltAndPaperBoardLayout>({ ...DEFAULT_SSAP_LAYOUT });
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

  const samples = [
    mockCard('crab-dark_blue-1'),
    mockCard('boat-yellow-1'),
    mockCard('fish-black-1'),
    mockCard('mermaid-white'),
  ];

  return (
    <div className="app-night-page min-h-dvh p-4 text-[var(--text-primary)]">
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <Link to="/" className="underline">
          ← หน้าแรก
        </Link>
        <h1 className="text-lg font-semibold">{SEA_SALT_AND_PAPER_TITLE} layout lab</h1>
        <span className="text-sm text-[var(--text-muted)]">· /dev/sea-salt-and-paper-layout</span>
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

        <div
          className="card overflow-hidden p-3"
          style={{
            backgroundImage: `linear-gradient(180deg, rgba(8,20,30,0.55), rgba(8,20,30,0.72)), url(${ssapTableBg()})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            padding: `${layout.tablePadRem}rem`,
          }}
        >
          <div
            className="flex flex-wrap items-end justify-center"
            style={{ gap: `${layout.discardGapRem}rem` }}
          >
            <img
              src={ssapCardImage(samples[0]!.artId)}
              alt={ssapCardAlt(samples[0]!)}
              style={{ width: `${layout.cardWidthRem}rem` }}
              className="rounded object-cover shadow"
              onError={ssapFallbackOnError}
            />
            <img
              src={ssapCardBack()}
              alt="back"
              style={{ width: `${layout.cardWidthRem}rem` }}
              className="rounded object-cover shadow"
              onError={ssapFallbackOnError}
            />
            <img
              src={ssapCardImage(samples[1]!.artId)}
              alt={ssapCardAlt(samples[1]!)}
              style={{ width: `${layout.cardWidthRem}rem` }}
              className="rounded object-cover shadow"
              onError={ssapFallbackOnError}
            />
          </div>
          <div className="mt-4 flex gap-2">
            {samples.map((c, i) => (
              <img
                key={c.id}
                src={ssapCardImage(c.artId)}
                alt={ssapCardAlt(c)}
                className="rounded border border-white/20 object-cover shadow"
                style={{
                  width: `${layout.cardWidthRem * 0.72}rem`,
                  marginLeft: i === 0 ? 0 : undefined,
                }}
                onError={ssapFallbackOnError}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
