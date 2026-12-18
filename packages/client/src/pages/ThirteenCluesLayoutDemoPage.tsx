import { useCallback, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  cardDefsFromIds,
  getThirteenCluesCard,
  thirteenCluesActiveCards,
  thirteenCluesInformantLetters,
  thirteenCluesRemovedSuits,
  type ThirteenCluesCardDef,
  type ThirteenCluesLogEntry,
  type ThirteenCluesPlayerView,
  type ThirteenCluesPublicPlayer,
} from 'shared';
import { ThirteenCluesGame } from '../games/13-clues/ThirteenCluesGame';
import { TC_TITLE } from '../games/13-clues/art';
import {
  DEFAULT_THIRTEEN_CLUES_LAYOUT,
  type ThirteenCluesBoardLayout,
} from '../games/13-clues/boardLayout';
import { ThirteenCluesBoard } from '../games/13-clues/components/ThirteenCluesBoard';
import { ThirteenCluesCardZoom } from '../games/13-clues/components/ThirteenCluesCardFace';
import { Button, Slider } from '../components/ui';
import '../games/13-clues/13-clues.css';

type EditTarget = keyof ThirteenCluesBoardLayout;
type Scenario = 'lab' | '4p' | '2p' | 'select' | 'steal' | 'over';

const TARGETS: { id: EditTarget; label: string; min: number; max: number; step: number }[] = [
  { id: 'cardWidthRem', label: 'Card width (rem)', min: 3, max: 7, step: 0.1 },
  { id: 'cardGapRem', label: 'Card gap (rem)', min: 0.1, max: 1.2, step: 0.05 },
  { id: 'screenGapRem', label: 'Screen gap (rem)', min: 0.2, max: 2, step: 0.05 },
  { id: 'informantWidthRem', label: 'Informant width (rem)', min: 2, max: 5, step: 0.1 },
  { id: 'seatMinWidthRem', label: 'Seat min width (rem)', min: 10, max: 24, step: 0.5 },
];

const NAMES = ['อลิซ', 'บ๊อบ', 'ชาญ', 'ดาว', 'เอก', 'ฟ้า'];

function pick(count: number, taken: Set<string>, pool: string[]): string[] {
  const out: string[] = [];
  for (const id of pool) {
    if (out.length >= count) break;
    if (taken.has(id)) continue;
    taken.add(id);
    out.push(id);
  }
  return out;
}

function buildView(scenario: Scenario): ThirteenCluesPlayerView {
  const playerCount = scenario === '2p' ? 2 : scenario === 'select' ? 4 : 4;
  const removedSuits = [...thirteenCluesRemovedSuits(playerCount)];
  const activeCardIds = thirteenCluesActiveCards(playerCount).map((c) => c.id);
  const ids = ['p1', 'p2', 'p3', 'p4'].slice(0, playerCount);
  const taken = new Set<string>();

  const byType = (type: string) => activeCardIds.filter((id) => id.startsWith(`${type}-`));
  const mysteries: Record<string, [string, string, string]> = {};
  const screens: Record<string, [string, string]> = {};
  for (const id of ids) {
    mysteries[id] = [
      pick(1, taken, byType('person'))[0]!,
      pick(1, taken, byType('location'))[0]!,
      pick(1, taken, byType('weapon'))[0]!,
    ];
  }
  for (const id of ids) {
    screens[id] = pick(2, taken, activeCardIds) as [string, string];
  }
  const informantLetters = thirteenCluesInformantLetters(playerCount);
  const informantCards = pick(informantLetters.length, taken, activeCardIds);

  const selecting = scenario === 'select';
  const over = scenario === 'over';

  const players: ThirteenCluesPublicPlayer[] = ids.map((id, i) => ({
    id,
    name: NAMES[i]!,
    magnifyingGlasses: scenario === 'steal' && id === 'p1' ? 0 : 3 - (i % 2),
    topSecretTokens: playerCount >= 3 && i !== 1 ? 1 : 0,
    outwardMystery:
      selecting || id === 'p1'
        ? null
        : (cardDefsFromIds(mysteries[id]!) as ThirteenCluesPublicPlayer['outwardMystery']),
    mysterySubmitted: selecting ? i % 2 === 1 : true,
    hiddenCount: 2,
    consultedInformantLetters: i === 1 ? ['A'] : [],
  }));

  const hiddenMe = screens.p1!;
  const visibleCardIds = [
    ...hiddenMe,
    ...ids.filter((id) => id !== 'p1').flatMap((id) => mysteries[id]!),
    informantCards[0]!,
  ];

  const log: ThirteenCluesLogEntry[] = [
    {
      id: 1,
      kind: 'question',
      askerId: 'p2',
      targetId: 'p3',
      question: { kind: 'color', color: 'red' },
      answer: 1,
      topSecret: false,
      redacted: false,
    },
    { id: 2, kind: 'informant', playerId: 'p3', letter: 'B' },
    {
      id: 3,
      kind: 'question',
      askerId: 'p4',
      targetId: 'p1',
      topSecret: true,
      redacted: false,
      question: { kind: 'category', category: 'indoor' },
      answer: 2,
    },
    { id: 4, kind: 'question', askerId: 'p2', targetId: 'p4', topSecret: true, redacted: true },
    { id: 5, kind: 'take_glass_supply', playerId: 'p1' },
  ];

  const reveal = over
    ? {
        seats: ids.map((id) => ({
          playerId: id,
          name: players.find((p) => p.id === id)!.name,
          outwardMystery: mysteries[id]!,
          hiddenCards: screens[id]!,
          isWinner: id === 'p3',
        })),
        informants: informantLetters.map((letter, i) => ({ letter, cardId: informantCards[i]! })),
      }
    : null;

  return {
    phase: selecting ? 'mystery_selection' : over ? 'game_over' : 'playing',
    topSecretVariant: playerCount >= 3,
    playerCount,
    removedSuits,
    activeCardIds,
    playerOrder: ids,
    players,
    informants: informantLetters.map((letter, i) => ({
      letter,
      card: i === 0 ? getThirteenCluesCard(informantCards[0]!) : null,
      consultedBy: i === 0 ? ['p1'] : i === 1 ? ['p2'] : [],
    })),
    magnifyingGlassSupply: 4,
    currentPlayerId: 'p1',
    turnStep: scenario === 'steal' ? 'steal_glass' : 'act',
    myId: 'p1',
    canAct: !over,
    you: {
      dealtCards: selecting
        ? cardDefsFromIds([
            ...byType('person').slice(0, 2),
            byType('location')[0]!,
            byType('weapon')[0]!,
            byType('weapon')[1]!,
          ])
        : null,
      hiddenCards: selecting
        ? null
        : {
            left: getThirteenCluesCard(hiddenMe[0]),
            right: getThirteenCluesCard(hiddenMe[1]),
          },
      consultedInformantLetters: ['A'],
      magnifyingGlasses: players[0]!.magnifyingGlasses,
      topSecretTokens: players[0]!.topSecretTokens,
      canAct: !over,
      visibleCardIds: selecting ? [] : visibleCardIds,
    },
    log: selecting ? [] : log,
    lastEvent: selecting ? 'เลือกปริศนาของคุณ' : 'บ๊อบ ถาม ชาญ: สีแดง → 1 ใบ',
    result: over ? { winners: ['p3'], reason: 'ชาญ กล่าวหาถูกต้อง' } : null,
    reveal,
    isTwoPlayer: playerCount === 2,
  };
}

export function ThirteenCluesLayoutDemoPage() {
  const [params] = useSearchParams();
  const scenario = (params.get('scenario') as Scenario | null) ?? 'lab';
  const [layout, setLayout] = useState<ThirteenCluesBoardLayout>({
    ...DEFAULT_THIRTEEN_CLUES_LAYOUT,
  });
  const [target, setTarget] = useState<EditTarget>('cardWidthRem');
  const [copied, setCopied] = useState(false);
  const [zoom, setZoom] = useState<ThirteenCluesCardDef | null>(null);
  const labView = useMemo(() => buildView('4p'), []);
  const view = useMemo(() => buildView(scenario), [scenario]);

  const onCopy = useCallback(async () => {
    await navigator.clipboard.writeText(JSON.stringify(layout, null, 2));
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  }, [layout]);

  if (scenario !== 'lab') {
    return (
      <div data-scenario={scenario}>
        <ThirteenCluesGame
          gameState={view}
          myId="p1"
          sendAction={() => {}}
          onLeave={() => {}}
          onRestart={() => {}}
        />
      </div>
    );
  }

  const meta = TARGETS.find((t) => t.id === target)!;

  return (
    <div className="page app-night-page tc-page min-h-dvh p-4">
      <div className="mx-auto flex max-w-5xl flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="font-display text-xl font-extrabold">{TC_TITLE} · Layout lab</h1>
            <p className="text-sm text-[var(--text-muted)]">
              ปรับขนาดการ์ด / ช่องว่าง แล้ว Copy JSON ไปวางใน <code>boardLayout.ts</code> · ลอง{' '}
              <code>?scenario=4p|2p|select|steal|over</code>
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setLayout({ ...DEFAULT_THIRTEEN_CLUES_LAYOUT })}
            >
              Reset
            </Button>
            <Button type="button" onClick={() => void onCopy()}>
              {copied ? 'Copied!' : 'Copy JSON'}
            </Button>
            <Link className="ui-btn ui-btn--outline" to="/">
              Home
            </Link>
          </div>
        </div>

        <div className="card space-y-3 p-3">
          <div className="flex flex-wrap gap-2">
            {TARGETS.map((t) => (
              <Button
                key={t.id}
                type="button"
                size="sm"
                variant={target === t.id ? 'primary' : 'secondary'}
                onClick={() => setTarget(t.id)}
              >
                {t.label}
              </Button>
            ))}
          </div>
          <Slider
            label={meta.label}
            valueLabel={String(layout[target])}
            min={meta.min}
            max={meta.max}
            step={meta.step}
            value={layout[target]}
            onChange={(e) => setLayout((prev) => ({ ...prev, [target]: Number(e.target.value) }))}
          />
        </div>

        <ThirteenCluesBoard view={labView} layout={layout} onZoom={setZoom} />
        <ThirteenCluesCardZoom card={zoom} onClose={() => setZoom(null)} />

        <pre className="overflow-auto rounded-md bg-black/30 p-3 text-xs">
          {JSON.stringify(layout, null, 2)}
        </pre>
      </div>
    </div>
  );
}
