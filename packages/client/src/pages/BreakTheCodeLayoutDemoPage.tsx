import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BTC_QUESTIONS, type BtcTile } from 'shared';
import { Button, Slider } from '../components/ui';
import { btcQuestionBackUrl, btcQuestionFrontUrl } from '../games/break-the-code/art';
import { BtcPlayerScreen } from '../games/break-the-code/components/BtcPlayerScreen';
import { BtcQuestionCard } from '../games/break-the-code/components/BtcQuestionCard';
import {
  DEFAULT_BREAK_THE_CODE_LAYOUT,
  type BreakTheCodeBoardLayout,
} from '../games/break-the-code/boardLayout';

type ScalarField = Exclude<keyof BreakTheCodeBoardLayout, 'tileSlotCenters5' | 'tileSlotCenters4'>;

const TARGETS: ReadonlyArray<{ id: ScalarField; label: string; min: number; max: number }> = [
  { id: 'questionCardWidth', label: 'Question card width hint', min: 14, max: 36 },
  { id: 'questionTextHeightPct', label: 'Text zone height %', min: 40, max: 55 },
  { id: 'questionTextPad', label: 'Question text pad %', min: 2, max: 10 },
  { id: 'questionTextMaxWidthPct', label: 'Text max width %', min: 70, max: 96 },
  { id: 'questionFontCqi', label: 'Font cqi', min: 4, max: 8 },
  { id: 'tileWidth', label: 'Tile width hint', min: 6, max: 18 },
  { id: 'questionGap', label: 'Question gap px', min: 2, max: 20 },
  { id: 'tileGap', label: 'Tile gap px', min: 2, max: 16 },
  { id: 'notepadCell', label: 'Notepad cell px', min: 24, max: 48 },
  { id: 'tileSlotTopPct', label: 'Tile slot top %', min: 55, max: 85 },
  { id: 'tileSlotWidthPct', label: 'Tile slot width %', min: 3.5, max: 8 },
  { id: 'tileSlotHeightPct', label: 'Tile slot height %', min: 20, max: 45 },
  { id: 'letterLabelTopPct', label: 'Letter label top %', min: 30, max: 55 },
];

const DEMO_TILES_5: readonly BtcTile[] = [
  { id: 'demo-a', color: 'black', value: 0 },
  { id: 'demo-b', color: 'white', value: 3 },
  { id: 'demo-c', color: 'green', value: 5 },
  { id: 'demo-d', color: 'white', value: 9 },
  { id: 'demo-e', color: 'black', value: 7 },
];

const DEMO_TILES_4: readonly BtcTile[] = DEMO_TILES_5.slice(0, 4);

const DEMO_COLUMNS_5 = ['a', 'b', 'c', 'd', 'e'] as const;
const DEMO_COLUMNS_4 = ['a', 'b', 'c', 'd'] as const;

function round(value: number): number {
  return Math.round(value * 10) / 10;
}

export function BreakTheCodeLayoutDemoPage() {
  const [layout, setLayout] = useState<BreakTheCodeBoardLayout>(() =>
    structuredClone(DEFAULT_BREAK_THE_CODE_LAYOUT),
  );
  const [target, setTarget] = useState<ScalarField>('questionTextHeightPct');
  const [copied, setCopied] = useState(false);
  const [disabledPreview, setDisabledPreview] = useState(true);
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
    <div className="page app-night-page btc-demo min-h-dvh w-full max-w-[100vw] overflow-x-hidden p-3 sm:p-4 text-[var(--text-1)]">
      <div className="mb-3 flex min-w-0 flex-wrap items-center gap-2 sm:gap-3">
        <Link to="/" className="text-sm underline">
          ← Home
        </Link>
        <h1 className="font-display text-lg font-bold sm:text-xl">Break the Code layout lab</h1>
        <span className="text-xs text-[var(--text-muted)]">/dev/break-the-code-layout</span>
      </div>

      <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(16rem,280px)]">
        <div className="min-w-0 space-y-4">
          <div className="rounded-lg border border-[var(--border-1)] bg-[var(--bg-secondary)] p-2 sm:p-3">
            <p className="mb-2 text-xs text-[var(--text-muted)]">
              5 tiles (a–e) — labeled row only
            </p>
            <BtcPlayerScreen
              layout={layout}
              tiles={DEMO_TILES_5}
              columns={DEMO_COLUMNS_5}
              showEmptySlots
            />
          </div>

          <div className="rounded-lg border border-[var(--border-1)] bg-[var(--bg-secondary)] p-2 sm:p-3">
            <p className="mb-2 text-xs text-[var(--text-muted)]">
              4 tiles (a–d) — labeled row only
            </p>
            <BtcPlayerScreen
              layout={layout}
              tiles={DEMO_TILES_4}
              columns={DEMO_COLUMNS_4}
              showEmptySlots
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold">All 21 question cards</h2>
            <label className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
              <input
                type="checkbox"
                checked={disabledPreview}
                onChange={(e) => setDisabledPreview(e.target.checked)}
              />
              Preview disabled (not your turn)
            </label>
          </div>

          <div
            className="grid min-w-0 grid-cols-2 justify-items-center rounded-xl border border-[var(--border-1)] bg-[linear-gradient(160deg,#1a2332_0%,#2c3e50_45%,#0f1720_100%)] p-3 sm:p-4 md:grid-cols-2 lg:grid-cols-3"
            style={{ gap: layout.questionGap }}
          >
            {BTC_QUESTIONS.map((q) => (
              <BtcQuestionCard
                key={q.id}
                questionId={q.id}
                layout={layout}
                disabled={disabledPreview}
                onClick={disabledPreview ? undefined : () => undefined}
              />
            ))}
            <img
              src={btcQuestionBackUrl()}
              alt="question back"
              className="w-full max-w-[22rem] rounded-lg shadow"
              style={{
                aspectRatio: '1039 / 744',
                objectFit: 'cover',
              }}
            />
          </div>

          <div className="rounded-xl border border-[var(--border-1)] bg-[var(--bg-elevated)] p-3">
            <p className="mb-2 text-xs text-[var(--text-muted)]">
              Blank question front (HTML text clipped above gear ≈75%)
            </p>
            <img
              src={btcQuestionFrontUrl()}
              alt="question front"
              className="mx-auto h-36 w-auto max-w-full rounded-lg border border-[#7a9a5a]/40"
            />
          </div>
        </div>

        <aside className="min-w-0 space-y-3 rounded-xl border border-[var(--border-1)] bg-[var(--bg-elevated)] p-3">
          <label className="block text-sm">
            Target
            <select
              className="mt-1 w-full max-w-full rounded border bg-[var(--bg-page)] px-2 py-1 text-sm"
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
          <div className="min-w-0 space-y-1">
            <div className="flex justify-between gap-2 text-xs">
              <span className="min-w-0 truncate">{activeTarget.label}</span>
              <span className="shrink-0 tabular-nums">{layout[target]}</span>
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
