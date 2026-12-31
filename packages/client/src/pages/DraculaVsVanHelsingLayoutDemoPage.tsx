import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { DVH_COLOR_HEX, DVH_COLORS, type DvhCard } from 'shared';
import { Button, Slider } from '../components/ui';
import { dvhCardFaceUrl, dvhCoverUrl, dvhImgOnError } from '../games/dracula-vs-van-helsing/art';
import {
  DEFAULT_DVH_LAYOUT,
  type DvhBoardLayout,
} from '../games/dracula-vs-van-helsing/boardLayout';
import { DvhCardFace } from '../games/dracula-vs-van-helsing/components/DvhCardFace';
import { DVH_COVER_DATA_URL } from '../games/dracula-vs-van-helsing/placeholders';

type ScalarField = Exclude<
  keyof DvhBoardLayout,
  | 'districtCenters'
  | 'opponentCardSlots'
  | 'ownCardSlots'
  | 'rankingSlots'
  | 'hpAnchor'
  | 'roundAnchor'
>;

const TARGETS: ReadonlyArray<{ id: ScalarField; label: string; min: number; max: number }> = [
  { id: 'cardWidthPct', label: 'Card width %', min: 8, max: 22 },
  { id: 'tokenSizePct', label: 'Token size %', min: 2, max: 10 },
  { id: 'colorTokenSizePct', label: 'Color token %', min: 3, max: 12 },
];

const DEMO_CARDS: DvhCard[] = [
  { id: 'red-1', color: 'red', value: 1, revealed: true },
  { id: 'yellow-3', color: 'yellow', value: 3, revealed: true },
  { id: 'purple-5', color: 'purple', value: 5, revealed: true },
  { id: 'green-7', color: 'green', value: 7, revealed: true },
  { id: 'red-8', color: 'red', value: 8, revealed: true },
];

function round(value: number): number {
  return Math.round(value * 10) / 10;
}

export function DraculaVsVanHelsingLayoutDemoPage() {
  const [layout, setLayout] = useState<DvhBoardLayout>(() => structuredClone(DEFAULT_DVH_LAYOUT));
  const [target, setTarget] = useState<ScalarField>('cardWidthPct');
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
    <div className="page app-night-page min-h-dvh w-full max-w-[100vw] overflow-x-hidden p-3 sm:p-4 text-[var(--text-1)]">
      <div className="mb-3 flex min-w-0 flex-wrap items-center gap-2 sm:gap-3">
        <Link to="/" className="text-sm underline">
          ← Home
        </Link>
        <h1 className="font-display text-lg font-bold sm:text-xl">
          Dracula vs Van Helsing layout lab
        </h1>
        <span className="text-xs text-[var(--text-muted)]">/dev/dracula-vs-van-helsing-layout</span>
      </div>

      <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(16rem,280px)]">
        <div className="min-w-0 space-y-4">
          <div className="relative aspect-[16/10] overflow-hidden rounded-xl border border-[var(--border-1)] bg-[linear-gradient(160deg,#1a1218_0%,#3a1f2a_45%,#0f1014_100%)]">
            <img
              src={dvhCoverUrl()}
              alt=""
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-25"
              onError={dvhImgOnError(DVH_COVER_DATA_URL)}
            />
            <span
              className="absolute -translate-x-1/2 -translate-y-1/2 rounded bg-black/55 px-2 py-1 text-xs font-semibold text-white"
              style={{
                left: `${layout.roundAnchor.left}%`,
                top: `${layout.roundAnchor.top}%`,
              }}
            >
              รอบ 1/5
            </span>
            {layout.rankingSlots.map((slot, i) => (
              <span
                key={i}
                className="absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-[0.65rem] font-bold text-white"
                style={{
                  left: `${slot.left}%`,
                  top: `${slot.top}%`,
                  width: `${layout.colorTokenSizePct}%`,
                  aspectRatio: '1',
                  background: DVH_COLOR_HEX[DVH_COLORS[i]!]!,
                }}
              >
                {i === 0 ? 'T' : i}
              </span>
            ))}
            {layout.opponentCardSlots.map((slot, i) => (
              <div
                key={`opp-${i}`}
                className="absolute -translate-x-1/2 -translate-y-1/2"
                style={{
                  left: `${slot.left}%`,
                  top: `${slot.top}%`,
                  width: `${layout.cardWidthPct}%`,
                }}
              >
                <DvhCardFace card={DEMO_CARDS[i]!} size="sm" />
              </div>
            ))}
            {layout.ownCardSlots.map((slot, i) => (
              <div
                key={`own-${i}`}
                className="absolute -translate-x-1/2 -translate-y-1/2"
                style={{
                  left: `${slot.left}%`,
                  top: `${slot.top}%`,
                  width: `${layout.cardWidthPct}%`,
                }}
              >
                <img
                  src={dvhCardFaceUrl(DEMO_CARDS[i]!.color, DEMO_CARDS[i]!.value)}
                  alt=""
                  className="w-full rounded-md"
                />
              </div>
            ))}
          </div>

          <p className="text-xs text-[var(--text-muted)]">
            เรือเป็นเพียงตัวนับรอบ — แสดงเป็นข้อความ «รอบ n/5» ไม่มี boat asset
          </p>
        </div>

        <aside className="space-y-3 rounded-xl border border-[var(--border-1)] bg-[var(--bg-secondary)] p-3">
          <label className="block text-sm">
            เป้า
            <select
              className="mt-1 w-full rounded border border-[var(--border-1)] bg-[var(--bg-elevated)] p-2"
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
          <Slider
            min={activeTarget.min}
            max={activeTarget.max}
            step={0.5}
            value={layout[target]}
            valueLabel={String(layout[target])}
            onChange={(e) => updateScalar(Number(e.target.value))}
          />
          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={copyJson}>
              {copied ? 'คัดลอกแล้ว' : 'Copy JSON'}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setLayout(structuredClone(DEFAULT_DVH_LAYOUT))}
            >
              Reset
            </Button>
          </div>
        </aside>
      </div>
    </div>
  );
}
