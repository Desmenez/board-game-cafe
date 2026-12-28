import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Slider } from '../components/ui';
import {
  btcGuideUrl,
  btcQuestionBackUrl,
  btcQuestionFrontUrl,
  btcScreenUrl,
  btcTileUrlByParts,
} from '../games/break-the-code/art';
import { BtcQuestionCard } from '../games/break-the-code/components/BtcQuestionCard';
import {
  DEFAULT_BREAK_THE_CODE_LAYOUT,
  type BreakTheCodeBoardLayout,
} from '../games/break-the-code/boardLayout';

type ScalarField = keyof BreakTheCodeBoardLayout;

const TARGETS: ReadonlyArray<{ id: ScalarField; label: string; min: number; max: number }> = [
  { id: 'questionCardWidth', label: 'Question card width %', min: 12, max: 28 },
  { id: 'questionTextHeightPct', label: 'Text zone height %', min: 35, max: 55 },
  { id: 'questionTextPad', label: 'Question text pad %', min: 4, max: 14 },
  { id: 'questionTextMaxWidthPct', label: 'Text max width %', min: 60, max: 90 },
  { id: 'questionFontVw', label: 'Font vw', min: 0.7, max: 2 },
  { id: 'tileWidth', label: 'Tile width hint', min: 6, max: 18 },
  { id: 'questionGap', label: 'Question gap px', min: 2, max: 20 },
  { id: 'tileGap', label: 'Tile gap px', min: 2, max: 16 },
  { id: 'notepadCell', label: 'Notepad cell px', min: 24, max: 48 },
  { id: 'screenHeight', label: 'Screen max height px', min: 40, max: 120 },
];

function round(value: number): number {
  return Math.round(value * 10) / 10;
}

export function BreakTheCodeLayoutDemoPage() {
  const [layout, setLayout] = useState<BreakTheCodeBoardLayout>(() =>
    structuredClone(DEFAULT_BREAK_THE_CODE_LAYOUT),
  );
  const [target, setTarget] = useState<ScalarField>('questionTextHeightPct');
  const [copied, setCopied] = useState(false);
  const activeTarget = useMemo(() => TARGETS.find((t) => t.id === target) ?? TARGETS[0]!, [target]);

  const updateScalar = useCallback(
    (value: number) => {
      setLayout((prev) => ({ ...prev, [target]: round(value) }));
    },
    [target],
  );

  const copyJson = async () => {
    await navigator.clipboard.writeText(JSON.stringify(layout, null, 2));
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="page app-night-page btc-demo min-h-dvh p-4 text-[var(--text-1)]">
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <Link to="/" className="text-sm underline">
          ← Home
        </Link>
        <h1 className="font-display text-xl font-bold">Break the Code layout lab</h1>
        <span className="text-xs text-[var(--text-muted)]">/dev/break-the-code-layout</span>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
        <div className="space-y-4">
          {btcScreenUrl() ? (
            <img
              src={btcScreenUrl()}
              alt="screen"
              className="w-full rounded-lg border border-[var(--border-1)] object-contain"
              style={{ maxHeight: layout.screenHeight }}
            />
          ) : null}

          <div
            className="flex flex-wrap justify-center rounded-xl border border-[var(--border-1)] bg-[linear-gradient(160deg,#1a2332_0%,#2c3e50_45%,#0f1720_100%)] p-4"
            style={{ gap: layout.questionGap }}
          >
            {[1, 7, 12, 17, 19, 21].map((id) => (
              <BtcQuestionCard key={id} questionId={id} layout={layout} />
            ))}
            <img
              src={btcQuestionBackUrl()}
              alt="question back"
              className="rounded-lg shadow"
              style={{
                width: `${layout.questionCardWidth}%`,
                minWidth: '8.5rem',
                maxWidth: '14rem',
                aspectRatio: '1039 / 744',
                objectFit: 'cover',
              }}
            />
          </div>

          <div className="flex flex-wrap items-end gap-2 rounded-xl border border-[var(--border-1)] bg-[var(--bg-elevated)] p-3">
            {(
              [
                ['black', 0],
                ['white', 3],
                ['green', 5],
                ['white', 9],
              ] as const
            ).map(([color, value], i) => (
              <img
                key={i}
                src={btcTileUrlByParts(color, value)}
                alt=""
                className="rounded-md object-contain shadow"
                style={{ width: `${layout.tileWidth}%`, maxWidth: '4rem', minWidth: '2.5rem' }}
              />
            ))}
            <img
              src={btcGuideUrl('slot-placeholder')}
              alt="slot"
              className="rounded-md object-contain opacity-90"
              style={{ width: `${layout.tileWidth}%`, maxWidth: '4rem', minWidth: '2.5rem' }}
            />
          </div>

          <div className="rounded-xl border border-[var(--border-1)] bg-[var(--bg-elevated)] p-3">
            <p className="mb-2 text-xs text-[var(--text-muted)]">
              Blank question front (HTML text overlays upper half; keep clear of bottom gear)
            </p>
            <img
              src={btcQuestionFrontUrl()}
              alt="question front"
              className="mx-auto h-36 w-auto rounded-lg border border-[#7a9a5a]/40"
            />
          </div>
        </div>

        <aside className="space-y-3 rounded-xl border border-[var(--border-1)] bg-[var(--bg-elevated)] p-3">
          <label className="block text-sm">
            Target
            <select
              className="mt-1 w-full rounded border bg-[var(--bg-page)] px-2 py-1 text-sm"
              value={target}
              onChange={(e) => setTarget(e.target.value as ScalarField)}
            >
              {TARGETS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>
          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span>{activeTarget.label}</span>
              <span className="tabular-nums">{layout[target]}</span>
            </div>
            <Slider
              min={activeTarget.min}
              max={activeTarget.max}
              step={0.5}
              value={layout[target]}
              onChange={(e) => updateScalar(Number(e.target.value))}
            />
          </div>
          <Button type="button" className="w-full" onClick={() => void copyJson()}>
            {copied ? 'Copied!' : 'Copy JSON'}
          </Button>
          <pre className="max-h-64 overflow-auto rounded bg-[var(--bg-page)] p-2 text-[0.65rem]">
            {JSON.stringify(layout, null, 2)}
          </pre>
        </aside>
      </div>
    </div>
  );
}
