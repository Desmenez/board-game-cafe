import { useCallback, useMemo, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import {
  LOST_CITIES_COLOURS,
  LOST_CITIES_TITLE,
  type LostCitiesCard,
  type LostCitiesPlayerView,
  type LostCitiesPublicPlayer,
  type LostCitiesRoundScore,
} from 'shared';
import { GameHistoryDisclosure } from '../components/game-shell';
import { PlayerHand, useHandOrder } from '../components/player-hand';
import { PlayerRosterStrip } from '../components/player-roster';
import { Button, Slider } from '../components/ui';
import {
  DEFAULT_LOST_CITIES_LAYOUT,
  type LostCitiesBoardLayout,
} from '../games/lost-cities/boardLayout';
import { lostCitiesCardAlt, lostCitiesCardImage } from '../games/lost-cities/art';
import { LostCitiesCardFace } from '../games/lost-cities/components/LostCitiesCardFace';
import { LostCitiesExpedition } from '../games/lost-cities/components/LostCitiesExpedition';
import { LostCitiesMiddleRow } from '../games/lost-cities/components/LostCitiesMiddleRow';
import { LostCitiesScoreBreakdown } from '../games/lost-cities/components/LostCitiesScoreBreakdown';
import { buildLostCitiesRosterSeats } from '../games/lost-cities/components/lostCitiesRosterSeats';
import '../games/lost-cities/lost-cities.css';

type EditTarget = keyof LostCitiesBoardLayout;

const TARGETS: { id: EditTarget; label: string; min: number; max: number; step: number }[] = [
  { id: 'expeditionStackRem', label: 'Stack offset (rem)', min: 0.6, max: 2.2, step: 0.05 },
  { id: 'cardWidthRem', label: 'Card width (rem)', min: 2.2, max: 4.5, step: 0.05 },
  { id: 'middleGapRem', label: 'Middle gap (rem)', min: 0.2, max: 1.2, step: 0.05 },
];

function card(colour: string, kind: 'wager' | 'number', value?: number, idx = 0): LostCitiesCard {
  return {
    id: kind === 'wager' ? `${colour}-wager-${idx}` : `${colour}-${value}`,
    colour,
    kind,
    value,
  };
}

function mockPlayers(): LostCitiesPublicPlayer[] {
  const colours = [...LOST_CITIES_COLOURS];
  const aExp: Record<string, LostCitiesCard[]> = Object.fromEntries(colours.map((c) => [c, []]));
  const bExp: Record<string, LostCitiesCard[]> = Object.fromEntries(colours.map((c) => [c, []]));
  aExp.yellow = [
    card('yellow', 'wager', undefined, 0),
    card('yellow', 'number', 3),
    card('yellow', 'number', 6),
  ];
  aExp.blue = [card('blue', 'number', 2), card('blue', 'number', 5)];
  aExp.purple = [card('purple', 'wager', undefined, 0), card('purple', 'wager', undefined, 1)];
  bExp.green = [
    card('green', 'wager', undefined, 0),
    card('green', 'number', 4),
    card('green', 'number', 8),
  ];
  bExp.orange = [card('orange', 'number', 7)];
  return [
    {
      id: 'p1',
      name: 'อลิซ',
      handCount: 8,
      expeditions: aExp,
      totalScore: 12,
      projectedRoundScore: -8,
      projectedByColour: {
        yellow: 9,
        blue: -13,
        purple: -40,
        green: 0,
        orange: 0,
      },
    },
    {
      id: 'p2',
      name: 'บ๊อบ',
      handCount: 8,
      expeditions: bExp,
      totalScore: 5,
      projectedRoundScore: -16,
      projectedByColour: {
        yellow: 0,
        blue: 0,
        purple: 0,
        green: -4,
        orange: -13,
      },
    },
  ];
}

function mockRoundScore(): LostCitiesRoundScore {
  const players = mockPlayers();
  return {
    roundNumber: 1,
    players: players.map((p) => ({
      playerId: p.id,
      name: p.name,
      byColour: LOST_CITIES_COLOURS.map((colour) => ({
        colour,
        score: p.projectedByColour[colour] ?? 0,
        cardCount: p.expeditions[colour]?.length ?? 0,
      })),
      roundTotal: p.projectedRoundScore,
      cumulativeTotal: p.totalScore + p.projectedRoundScore,
    })),
  };
}

function mockView(): LostCitiesPlayerView {
  const players = mockPlayers();
  const colours = [...LOST_CITIES_COLOURS];
  return {
    phase: 'playing',
    colours,
    totalRounds: 3,
    roundNumber: 2,
    playerOrder: ['p1', 'p2'],
    players,
    currentPlayerId: 'p1',
    roundStarterId: 'p1',
    turnStep: 'draw',
    myId: 'p1',
    canAct: true,
    myHand: [
      card('yellow', 'number', 8),
      card('blue', 'wager', undefined, 1),
      card('purple', 'number', 3),
      card('green', 'number', 9),
      card('orange', 'wager', undefined, 0),
      card('orange', 'number', 2),
      card('blue', 'number', 10),
      card('green', 'number', 5),
    ],
    deckCount: 22,
    discardTops: {
      yellow: card('yellow', 'number', 4),
      blue: null,
      purple: card('purple', 'number', 7),
      green: null,
      orange: card('orange', 'number', 5),
    },
    discardCounts: { yellow: 2, blue: 0, purple: 1, green: 0, orange: 3 },
    justDiscardedColour: 'orange',
    legalDiscardDraws: ['yellow', 'purple'],
    roundScores: [],
    roundAcks: [],
    lastEvent: 'อลิซ ทิ้งการ์ดลงกองส้ม — จั่วได้',
    result: null,
    latestRoundScore: null,
  };
}

export function LostCitiesLayoutDemoPage() {
  const handOrder = useHandOrder();
  const [layout, setLayout] = useState(() => structuredClone(DEFAULT_LOST_CITIES_LAYOUT));
  const [target, setTarget] = useState<EditTarget>('cardWidthRem');
  const [copied, setCopied] = useState(false);
  const [showRoundEnd, setShowRoundEnd] = useState(false);
  const view = useMemo(() => mockView(), []);
  const me = view.players.find((p) => p.id === view.myId)!;
  const opponent = view.players.find((p) => p.id !== view.myId)!;
  const rosterSeats = useMemo(() => buildLostCitiesRosterSeats(view), [view]);
  const roundScore = useMemo(() => mockRoundScore(), []);
  const activeTarget = TARGETS.find((t) => t.id === target) ?? TARGETS[0]!;

  const nudge = useCallback(
    (delta: number) => {
      setLayout((prev) => {
        const { min, max } = TARGETS.find((t) => t.id === target) ?? TARGETS[0]!;
        const next = Math.min(max, Math.max(min, prev[target] + delta));
        return { ...prev, [target]: Math.round(next * 100) / 100 };
      });
    },
    [target],
  );

  const exportJson = async () => {
    await navigator.clipboard.writeText(JSON.stringify(layout, null, 2));
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div
      className="app-night-page lc-page min-h-dvh p-4 text-ink"
      style={
        {
          ['--lc-card-w' as string]: `${layout.cardWidthRem}rem`,
          ['--lc-stack-y' as string]: `${layout.expeditionStackRem}rem`,
          ['--lc-middle-gap' as string]: `${layout.middleGapRem}rem`,
          paddingBottom: 'var(--lc-hand-reserve)',
        } as CSSProperties
      }
    >
      <header className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="m-0 text-sm text-[var(--text-muted)]">
            <Link to="/">← กลับ</Link>
          </p>
          <h1 className="m-0 text-xl font-semibold">{LOST_CITIES_TITLE} · layout lab</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="secondary" onClick={() => setShowRoundEnd((v) => !v)}>
            {showRoundEnd ? 'ซ่อนสรุปรอบ' : 'โชว์สรุปรอบ'}
          </Button>
          <Button type="button" onClick={exportJson}>
            {copied ? 'คัดลอกแล้ว' : 'Copy JSON'}
          </Button>
        </div>
      </header>

      <div className="mb-4 grid gap-3 rounded-card border border-rule bg-paper-2 p-3 sm:grid-cols-2">
        <label className="block text-sm">
          ปรับ
          <select
            className="mt-1 w-full rounded border border-rule bg-paper px-2 py-1"
            value={target}
            onChange={(e) => setTarget(e.target.value as EditTarget)}
          >
            {TARGETS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
        </label>
        <div>
          <Slider
            min={activeTarget.min}
            max={activeTarget.max}
            step={activeTarget.step}
            value={layout[target]}
            valueLabel={String(layout[target])}
            onChange={(e) => {
              const v = Number(e.target.value);
              setLayout((prev) => ({ ...prev, [target]: Math.round(v * 100) / 100 }));
            }}
          />
          <div className="mt-1 flex items-center gap-2 text-sm">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => nudge(-activeTarget.step)}
            >
              −
            </Button>
            <code>{layout[target]}</code>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => nudge(activeTarget.step)}
            >
              +
            </Button>
          </div>
        </div>
      </div>

      <GameHistoryDisclosure title="ผู้เล่น · 2 คน" defaultOpen className="mb-3">
        <PlayerRosterStrip
          layout="grid"
          myId={view.myId}
          ariaLabel="demo roster"
          seats={rosterSeats}
        />
      </GameHistoryDisclosure>

      <section className="card lc-board p-3 sm:p-4">
        <div>
          <p className="lc-row-label">คู่แข่ง · {opponent.name}</p>
          <div className="lc-expeditions">
            {view.colours.map((colour) => (
              <LostCitiesExpedition
                key={`opp-${colour}`}
                colour={colour}
                cards={opponent.expeditions[colour] ?? []}
                mirror
              />
            ))}
          </div>
        </div>

        <div style={{ ['--lc-middle-gap' as string]: `${layout.middleGapRem}rem` }}>
          <p className="lc-row-label">กองทิ้ง · กองจั่วเหลือ {view.deckCount} ใบ</p>
          <LostCitiesMiddleRow
            colours={view.colours}
            discardTops={view.discardTops}
            discardCounts={view.discardCounts}
            deckCount={view.deckCount}
            justDiscardedColour={view.justDiscardedColour}
            legalDiscardDraws={view.legalDiscardDraws}
            canDraw
            onDrawDeck={() => undefined}
            onDrawDiscard={() => undefined}
          />
        </div>

        <div>
          <p className="lc-row-label">เส้นทางของคุณ</p>
          <div className="lc-expeditions">
            {view.colours.map((colour) => (
              <LostCitiesExpedition
                key={`me-${colour}`}
                colour={colour}
                cards={me.expeditions[colour] ?? []}
                projectedScore={me.projectedByColour[colour] ?? 0}
              />
            ))}
          </div>
        </div>
      </section>

      {showRoundEnd ? (
        <section className="card mt-4 p-4">
          <LostCitiesScoreBreakdown score={roundScore} myId={view.myId} colours={view.colours} />
        </section>
      ) : null}

      <div className="lc-hand-spacer" aria-hidden />
      <PlayerHand
        {...handOrder}
        cards={view.myHand}
        getCardId={(c) => c.id}
        dragMode="reorder"
        getPreview={(c) => ({
          src: lostCitiesCardImage(c),
          alt: lostCitiesCardAlt(c),
          caption: lostCitiesCardAlt(c),
        })}
        renderCard={({ card }) => <LostCitiesCardFace card={card} className="!w-full" />}
        aria-label="มือของคุณ (demo)"
      />

      <pre className="mt-4 overflow-auto rounded border border-rule bg-paper-2 p-3 text-xs">
        {JSON.stringify(layout, null, 2)}
      </pre>
    </div>
  );
}
