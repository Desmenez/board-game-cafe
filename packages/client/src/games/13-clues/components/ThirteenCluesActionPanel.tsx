import { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import {
  THIRTEEN_CLUES_CATEGORIES,
  THIRTEEN_CLUES_CATEGORY_LABEL_TH,
  THIRTEEN_CLUES_COLORS,
  getThirteenCluesCard,
  thirteenCluesQuestionLabelTh,
  type ThirteenCluesAction,
  type ThirteenCluesCardDef,
  type ThirteenCluesCategory,
  type ThirteenCluesColor,
  type ThirteenCluesHiddenSlot,
  type ThirteenCluesInformantLetter,
  type ThirteenCluesPlayerView,
  type ThirteenCluesQuestionKind,
  type ThirteenCluesType,
} from 'shared';
import { PlayerTargetPicker } from '../../../components/player-target';
import {
  Button,
  Checkbox,
  Chip,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '../../../components/ui';
import { cn } from '../../../utils/cn';
import { TC_COLOR_HEX, TC_COLOR_LABEL, TC_TYPE_LABEL, TC_TYPE_ORDER } from '../art';
import { useThirteenCluesCasebookMarks } from '../casebookMarks';
import { ThirteenCluesCardFace } from './ThirteenCluesCardFace';

type Mode = 'question' | 'consult' | 'accuse';
type QuestionMode = 'color' | 'category';

type Props = {
  view: ThirteenCluesPlayerView;
  onAction: (action: ThirteenCluesAction) => void;
  casebookKey: string;
  className?: string;
};

function accuseHint(
  yesByType: Record<ThirteenCluesType, ThirteenCluesCardDef[]>,
  visible: Set<string>,
): string {
  const parts: string[] = [];
  for (const type of TC_TYPE_ORDER) {
    const cards = yesByType[type];
    const seen = cards.filter((card) => visible.has(card.id));
    if (cards.length === 0) parts.push(`${TC_TYPE_LABEL[type]} ยังไม่มี ✓`);
    else if (cards.length > 1)
      parts.push(`${TC_TYPE_LABEL[type]} มี ✓ ${cards.length} ใบ — เหลือไว้ 1 ใบ`);
    else if (seen.length > 0)
      parts.push(`${TC_TYPE_LABEL[type]} ที่เลือกเป็นการ์ดที่คุณเห็นอยู่แล้ว`);
  }
  return parts.join(' · ');
}

export function ThirteenCluesActionPanel({ view, onAction, casebookKey, className }: Props) {
  const current = view.players.find((p) => p.id === view.currentPlayerId);
  const glasses = view.you.magnifyingGlasses;
  const myTurn = view.phase === 'playing' && view.currentPlayerId === view.myId && view.canAct;

  const others = useMemo(
    () => view.players.filter((p) => p.id !== view.myId),
    [view.players, view.myId],
  );
  const soleOpponent = others.length === 1 ? others[0]!.id : null;

  const [mode, setMode] = useState<Mode>('question');
  const [targetId, setTargetId] = useState<string | null>(soleOpponent);
  const [qMode, setQMode] = useState<QuestionMode>('color');
  const [color, setColor] = useState<ThirteenCluesColor | null>(null);
  const [category, setCategory] = useState<ThirteenCluesCategory | null>(null);
  const [slot, setSlot] = useState<ThirteenCluesHiddenSlot | null>(null);
  const [topSecret, setTopSecret] = useState(false);
  const [letter, setLetter] = useState<ThirteenCluesInformantLetter | null>(null);
  const [confirmAccuse, setConfirmAccuse] = useState(false);
  const { marks } = useThirteenCluesCasebookMarks(casebookKey);
  const visible = useMemo(() => new Set(view.you.visibleCardIds), [view.you.visibleCardIds]);
  const yesByType = useMemo(() => {
    const grouped: Record<ThirteenCluesType, ThirteenCluesCardDef[]> = {
      person: [],
      location: [],
      weapon: [],
    };
    for (const [id, mark] of Object.entries(marks)) {
      if (mark !== 'yes') continue;
      try {
        const card = getThirteenCluesCard(id);
        grouped[card.type].push(card);
      } catch {
        /* ignore unknown marks */
      }
    }
    return grouped;
  }, [marks]);

  useEffect(() => {
    setConfirmAccuse(false);
  }, [marks]);

  if (view.phase !== 'playing') return null;

  if (!myTurn) {
    return (
      <section className={cn('tc-panel tc-actions', className)} aria-live="polite">
        <h2 className="tc-panel__title">ตาของ {current?.name ?? '…'}</h2>
        <p className="tc-muted m-0 text-sm">
          รอผู้เล่นคนอื่นสอบสวน — ระหว่างนี้ใช้สมุดจดสืบสวนเพื่อไล่เหตุผลได้เลย
        </p>
      </section>
    );
  }

  if (view.turnStep === 'steal_glass') {
    const options = others.map((p) => ({
      id: p.id,
      name: `${p.name} · แว่นขยาย ${p.magnifyingGlasses}`,
      disabled: p.magnifyingGlasses <= 0,
    }));
    return (
      <section className={cn('tc-panel tc-actions', className)}>
        <PlayerTargetPicker
          title="ขโมยแว่นขยาย"
          hint="แว่นขยายของคุณหมดและกองกลางไม่เหลือ — เลือกผู้เล่นที่จะขโมยแว่นขยาย 1 อันก่อนเริ่มสอบสวน"
          options={options}
          onSelect={(id) => onAction({ type: 'steal-glass', fromPlayerId: id })}
          emptyMessage="ไม่มีใครมีแว่นขยายให้ขโมย"
        />
      </section>
    );
  }

  const informantsAvailable = view.informants.length > 0;
  const consulted = new Set(view.you.consultedInformantLetters);
  const consultable = view.informants.filter((i) => !consulted.has(i.letter));
  const colors = THIRTEEN_CLUES_COLORS.filter((c) => !view.removedSuits.includes(c));
  const canSpend = view.isTwoPlayer || glasses > 0;
  const hasToken = view.topSecretVariant && !view.isTwoPlayer && view.you.topSecretTokens > 0;

  const question: ThirteenCluesQuestionKind | null =
    qMode === 'color' && color
      ? { kind: 'color', color }
      : qMode === 'category' && category
        ? { kind: 'category', category }
        : null;
  const target = others.find((p) => p.id === targetId) ?? null;
  const needsSlot = view.isTwoPlayer;
  const questionReady = Boolean(target && question && canSpend && (!needsSlot || slot));

  const submitQuestion = () => {
    if (!questionReady || !target || !question) return;
    onAction({
      type: 'question-witness',
      targetId: target.id,
      question,
      ...(needsSlot && slot ? { hiddenSlot: slot } : {}),
      ...(hasToken && topSecret ? { useTopSecret: true } : {}),
    });
    setColor(null);
    setCategory(null);
    setSlot(null);
    setTopSecret(false);
  };

  const accuseCards = TC_TYPE_ORDER.map((type) => yesByType[type][0]).filter(
    (card): card is ThirteenCluesCardDef => Boolean(card),
  );
  const accuseReady =
    TC_TYPE_ORDER.every((type) => yesByType[type].length === 1) &&
    accuseCards.every((card) => !visible.has(card.id));

  const submitAccuse = () => {
    if (!accuseReady) return;
    onAction({
      type: 'accuse',
      personId: yesByType.person[0]!.id,
      locationId: yesByType.location[0]!.id,
      weaponId: yesByType.weapon[0]!.id,
    });
    setConfirmAccuse(false);
  };

  const activeMode = mode === 'consult' && !informantsAvailable ? 'question' : mode;

  return (
    <section className={cn('tc-panel tc-actions tc-actions--turn', className)}>
      <header className="tc-panel__head tc-actions__head">
        <div>
          <h2 className="tc-panel__title">ตาของคุณ — เลือกการกระทำ</h2>
          <p className="tc-muted m-0 text-xs">
            {view.isTwoPlayer ? (
              'โหมด 2 คน — 1 การกระทำต่อเทิร์น ไม่ใช้แว่นขยาย'
            ) : (
              <>
                <span className="inline-flex items-center gap-1">
                  <Search size={12} aria-hidden /> แว่นขยายของคุณ {glasses} อัน
                </span>
                {` · กองกลาง ${view.magnifyingGlassSupply}`}
              </>
            )}
          </p>
        </div>
      </header>

      <Tabs
        value={activeMode}
        onValueChange={(value) => setMode(value as Mode)}
        className="flex flex-col gap-2"
      >
        <TabsList aria-label="การกระทำ" className="tc-actions__tabs">
          <TabsTrigger value="question">ถามพยาน</TabsTrigger>
          {informantsAvailable ? <TabsTrigger value="consult">แอบดูสายลับ</TabsTrigger> : null}
          <TabsTrigger value="accuse">กล่าวหา</TabsTrigger>
        </TabsList>

        <TabsContent value="question" className="tc-q">
          <div className="tc-q__row" role="group" aria-label="เลือกพยาน">
            <span className="tc-q__label">พยาน</span>
            <div className="tc-chips">
              {others.map((p) => (
                <Chip key={p.id} selected={targetId === p.id} onClick={() => setTargetId(p.id)}>
                  {p.name}
                </Chip>
              ))}
            </div>
          </div>

          <div className="tc-q__row" role="group" aria-label="ถามเรื่อง">
            <span className="tc-q__label">ถามเรื่อง</span>
            <div className="tc-chips tc-q__seg">
              <Chip selected={qMode === 'color'} onClick={() => setQMode('color')}>
                สี
              </Chip>
              <Chip selected={qMode === 'category'} onClick={() => setQMode('category')}>
                ประเภท
              </Chip>
            </div>
            {qMode === 'color'
              ? colors.map((c) => (
                  <Chip key={c} selected={color === c} onClick={() => setColor(c)}>
                    <i className="tc-swatch" style={{ background: TC_COLOR_HEX[c] }} aria-hidden />
                    {TC_COLOR_LABEL[c]}
                  </Chip>
                ))
              : THIRTEEN_CLUES_CATEGORIES.map((c) => (
                  <Chip key={c} selected={category === c} onClick={() => setCategory(c)}>
                    {THIRTEEN_CLUES_CATEGORY_LABEL_TH[c]}
                  </Chip>
                ))}
          </div>

          {needsSlot ? (
            <div className="tc-q__slot">
              <div
                className="tc-q__row"
                role="group"
                aria-labelledby="tc-q-slot-label"
                aria-describedby="tc-q-slot-hint"
              >
                <span id="tc-q-slot-label" className="tc-q__label tc-q__label--wide">
                  3. นับรวมการ์ดลับหลังฉากของอีกฝ่ายใบไหน (กติกา 2 คน)
                </span>
                <div className="tc-chips">
                  {(['left', 'right'] as const).map((s) => (
                    <Chip key={s} selected={slot === s} onClick={() => setSlot(s)}>
                      ใบ{s === 'left' ? 'ซ้าย' : 'ขวา'}
                    </Chip>
                  ))}
                </div>
              </div>
              <p id="tc-q-slot-hint" className="tc-muted m-0 text-xs">
                คำตอบจะนับจาก 3 ใบหน้าฉากคุณ + การ์ดลับของอีกฝ่ายเฉพาะใบที่เลือก 1 ใบ
              </p>
            </div>
          ) : null}

          {hasToken ? (
            <Checkbox
              checked={topSecret}
              onChange={(e) => setTopSecret(e.target.checked)}
              label="ใช้ Top Secret"
              description="ถามแบบลับ — มีแค่คุณกับพยานที่เห็นคำถามและคำตอบ (ใช้ได้ 1 ครั้ง)"
            />
          ) : null}

          {!canSpend ? <p className="tc-warn">ไม่มีแว่นขยายให้ใช้ถามแล้ว</p> : null}
          <div className="tc-q__foot">
            <p className="tc-summary" aria-live="polite">
              {target && question
                ? view.isTwoPlayer
                  ? `ถาม ${target.name}: นับจาก 3 ใบหน้าฉากคุณ + การ์ดลับใบที่เลือก มี "${thirteenCluesQuestionLabelTh(question)}" กี่ใบ?`
                  : `ถาม ${target.name}: พยานมองเห็นการ์ด "${thirteenCluesQuestionLabelTh(question)}" กี่ใบ?`
                : 'เลือกพยานและหัวข้อคำถาม'}
            </p>
            <Button size="sm" disabled={!questionReady} onClick={submitQuestion}>
              {view.isTwoPlayer ? 'ถามพยาน' : 'ถามพยาน (ใช้แว่นขยาย 1 อัน)'}
            </Button>
          </div>
        </TabsContent>

        {informantsAvailable ? (
          <TabsContent value="consult" className="tc-form">
            <fieldset className="tc-fieldset">
              <legend>เลือกผู้ให้ข้อมูลที่จะแอบดู (ผู้ให้ข้อมูลเก็บเบาะแส 1 ใบไว้)</legend>
              <div className="tc-chips">
                {view.informants.map((inf) => {
                  const already = consulted.has(inf.letter);
                  return (
                    <Chip
                      key={inf.letter}
                      selected={letter === inf.letter}
                      className="min-w-10 justify-center font-bold"
                      title={already ? 'คุณเปิดดูแล้ว — ดูซ้ำได้' : `ผู้ให้ข้อมูล ${inf.letter}`}
                      onClick={() => setLetter(inf.letter)}
                    >
                      {inf.letter}
                    </Chip>
                  );
                })}
              </div>
            </fieldset>
            {consultable.length === 0 ? (
              <p className="tc-warn">คุณเปิดดูผู้ให้ข้อมูลครบทุกคนแล้ว — ดูซ้ำได้ถ้าต้องการ</p>
            ) : null}
            {!canSpend ? <p className="tc-warn">ไม่มีแว่นขยายให้ใช้แล้ว</p> : null}
            <div className="tc-actions-row">
              <Button
                disabled={!letter || !canSpend}
                onClick={() => {
                  if (!letter) return;
                  onAction({ type: 'consult-informant', letter });
                  setLetter(null);
                }}
              >
                {letter ? `แอบดูผู้ให้ข้อมูล ${letter}` : 'เลือกผู้ให้ข้อมูล'}
              </Button>
            </div>
          </TabsContent>
        ) : null}

        <TabsContent value="accuse" className="tc-form">
          {accuseReady ? (
            <>
              <p className="tc-muted m-0 text-sm">
                การ์ดที่ทำเครื่องหมาย ✓ ใช่แน่นอน ในสมุดจดสืบสวน — ตรวจให้ครบแล้วกดกล่าวหา
              </p>
              <div className="tc-accuse-pick">
                {accuseCards.map((card) => (
                  <ThirteenCluesCardFace
                    key={card.id}
                    card={card}
                    badges
                    tag={TC_TYPE_LABEL[card.type]}
                  />
                ))}
              </div>
              <div className="tc-actions-row">
                {confirmAccuse ? (
                  <>
                    <Button variant="danger" onClick={submitAccuse}>
                      ยืนยันการกล่าวหา
                    </Button>
                    <Button variant="secondary" onClick={() => setConfirmAccuse(false)}>
                      ยกเลิก
                    </Button>
                    <span className="tc-warn">กล่าวหาผิดมีผลทันที คิดให้ดีก่อน</span>
                  </>
                ) : (
                  <Button
                    variant="danger"
                    disabled={!canSpend}
                    onClick={() => setConfirmAccuse(true)}
                  >
                    กล่าวหา
                  </Button>
                )}
              </div>
            </>
          ) : (
            <>
              <p className="tc-muted m-0 text-sm">
                กล่าวหาได้เมื่อทำเครื่องหมาย ✓ ใช่แน่นอน ในสมุดจดสืบสวน ให้ครบ ผู้ต้องสงสัย 1 +
                สถานที่ 1 + อาวุธ 1 (การ์ดที่คุณเห็นอยู่แล้วใช้ไม่ได้)
              </p>
              <p className="tc-summary" aria-live="polite">
                {accuseHint(yesByType, visible)}
              </p>
            </>
          )}
          {!canSpend ? <p className="tc-warn">ไม่มีแว่นขยายให้ใช้กล่าวหาแล้ว</p> : null}
        </TabsContent>
      </Tabs>
    </section>
  );
}
