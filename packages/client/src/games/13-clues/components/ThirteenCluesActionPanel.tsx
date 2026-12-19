import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import {
  THIRTEEN_CLUES_CATEGORIES,
  THIRTEEN_CLUES_CATEGORY_LABEL_TH,
  THIRTEEN_CLUES_COLORS,
  thirteenCluesQuestionLabelTh,
  type ThirteenCluesAction,
  type ThirteenCluesCategory,
  type ThirteenCluesColor,
  type ThirteenCluesHiddenSlot,
  type ThirteenCluesInformantLetter,
  type ThirteenCluesPlayerView,
  type ThirteenCluesQuestionKind,
  type ThirteenCluesType,
} from 'shared';
import { PlayerTargetPicker } from '../../../components/player-target';
import { Button, Checkbox } from '../../../components/ui';
import { cn } from '../../../utils/cn';
import {
  TC_COLOR_HEX,
  TC_COLOR_LABEL,
  TC_TYPE_LABEL,
  TC_TYPE_ORDER,
  cardsByTypeSorted,
} from '../art';
import { ThirteenCluesCardFace } from './ThirteenCluesCardFace';

type Mode = 'question' | 'consult' | 'accuse';
type QuestionMode = 'color' | 'category';

type Props = {
  view: ThirteenCluesPlayerView;
  onAction: (action: ThirteenCluesAction) => void;
  className?: string;
};

export function ThirteenCluesActionPanel({ view, onAction, className }: Props) {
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
  const [picks, setPicks] = useState<Partial<Record<ThirteenCluesType, string>>>({});
  const [confirmAccuse, setConfirmAccuse] = useState(false);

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

  const accuseReady = TC_TYPE_ORDER.every((t) => picks[t]);
  const visible = new Set(view.you.visibleCardIds);

  const submitAccuse = () => {
    if (!accuseReady) return;
    onAction({
      type: 'accuse',
      personId: picks.person!,
      locationId: picks.location!,
      weaponId: picks.weapon!,
    });
    setConfirmAccuse(false);
    setPicks({});
  };

  const tabs: { id: Mode; label: string; hidden?: boolean }[] = [
    { id: 'question', label: 'ถามพยาน' },
    { id: 'consult', label: 'แอบดูสายลับ', hidden: !informantsAvailable },
    { id: 'accuse', label: 'กล่าวหา' },
  ];

  return (
    <section className={cn('tc-panel tc-actions tc-actions--turn', className)}>
      <header className="tc-panel__head">
        <div>
          <h2 className="tc-panel__title">ตาของคุณ — เลือกการกระทำ</h2>
          <p className="tc-muted m-0 text-sm">
            {view.isTwoPlayer ? (
              'โหมด 2 คน — 1 การกระทำต่อเทิร์น ไม่ใช้แว่นขยาย'
            ) : (
              <>
                <span className="inline-flex items-center gap-1">
                  <Search size={13} aria-hidden /> แว่นขยายของคุณ {glasses} อัน
                </span>
                {` · กองกลาง ${view.magnifyingGlassSupply}`}
              </>
            )}
          </p>
        </div>
      </header>

      <div className="tc-tabs" role="tablist" aria-label="การกระทำ">
        {tabs
          .filter((t) => !t.hidden)
          .map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={mode === t.id}
              className={cn('tc-tab', mode === t.id && 'tc-tab--active')}
              onClick={() => setMode(t.id)}
            >
              {t.label}
            </button>
          ))}
      </div>

      {mode === 'question' ? (
        <div className="tc-form">
          <fieldset className="tc-fieldset">
            <legend>1. เลือกพยาน</legend>
            <div className="tc-chips">
              {others.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={cn('tc-chip', targetId === p.id && 'tc-chip--on')}
                  aria-pressed={targetId === p.id}
                  onClick={() => setTargetId(p.id)}
                >
                  {p.name}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="tc-fieldset">
            <legend>2. ถามเรื่อง</legend>
            <div className="tc-chips tc-chips--seg">
              <button
                type="button"
                className={cn('tc-chip', qMode === 'color' && 'tc-chip--on')}
                aria-pressed={qMode === 'color'}
                onClick={() => setQMode('color')}
              >
                สี
              </button>
              <button
                type="button"
                className={cn('tc-chip', qMode === 'category' && 'tc-chip--on')}
                aria-pressed={qMode === 'category'}
                onClick={() => setQMode('category')}
              >
                ประเภท
              </button>
            </div>
            {qMode === 'color' ? (
              <div className="tc-chips">
                {colors.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={cn('tc-chip tc-chip--color', color === c && 'tc-chip--on')}
                    aria-pressed={color === c}
                    onClick={() => setColor(c)}
                  >
                    <i className="tc-swatch" style={{ background: TC_COLOR_HEX[c] }} aria-hidden />
                    {TC_COLOR_LABEL[c]}
                  </button>
                ))}
              </div>
            ) : (
              <div className="tc-chips">
                {THIRTEEN_CLUES_CATEGORIES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={cn('tc-chip', category === c && 'tc-chip--on')}
                    aria-pressed={category === c}
                    onClick={() => setCategory(c)}
                  >
                    {THIRTEEN_CLUES_CATEGORY_LABEL_TH[c]}
                  </button>
                ))}
              </div>
            )}
          </fieldset>

          {needsSlot ? (
            <fieldset className="tc-fieldset">
              <legend>3. การ์ดหลังฉากของคู่แข่งที่จะให้พยานดู</legend>
              <div className="tc-chips tc-chips--seg">
                {(['left', 'right'] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    className={cn('tc-chip', slot === s && 'tc-chip--on')}
                    aria-pressed={slot === s}
                    onClick={() => setSlot(s)}
                  >
                    ใบ{s === 'left' ? 'ซ้าย' : 'ขวา'}
                  </button>
                ))}
              </div>
            </fieldset>
          ) : null}

          {hasToken ? (
            <Checkbox
              checked={topSecret}
              onChange={(e) => setTopSecret(e.target.checked)}
              label="ใช้ Top Secret"
              description="ถามแบบลับ — มีแค่คุณกับพยานที่เห็นคำถามและคำตอบ (ใช้ได้ 1 ครั้ง)"
            />
          ) : null}

          <p className="tc-summary" aria-live="polite">
            {target && question
              ? `ถาม ${target.name}: พยานมองเห็นการ์ด "${thirteenCluesQuestionLabelTh(question)}" กี่ใบ?`
              : 'เลือกพยานและหัวข้อคำถาม'}
          </p>
          {!canSpend ? <p className="tc-warn">ไม่มีแว่นขยายให้ใช้ถามแล้ว</p> : null}
          <div className="tc-actions-row">
            <Button disabled={!questionReady} onClick={submitQuestion}>
              {view.isTwoPlayer ? 'ถามพยาน' : 'ถามพยาน (ใช้แว่นขยาย 1 อัน)'}
            </Button>
          </div>
        </div>
      ) : null}

      {mode === 'consult' && informantsAvailable ? (
        <div className="tc-form">
          <fieldset className="tc-fieldset">
            <legend>เลือกผู้ให้ข้อมูลที่จะแอบดู (ผู้ให้ข้อมูลเก็บเบาะแส 1 ใบไว้)</legend>
            <div className="tc-chips">
              {view.informants.map((inf) => {
                const already = consulted.has(inf.letter);
                return (
                  <button
                    key={inf.letter}
                    type="button"
                    className={cn(
                      'tc-chip tc-chip--letter',
                      letter === inf.letter && 'tc-chip--on',
                    )}
                    aria-pressed={letter === inf.letter}
                    title={already ? 'คุณเปิดดูแล้ว — ดูซ้ำได้' : `ผู้ให้ข้อมูล ${inf.letter}`}
                    onClick={() => setLetter(inf.letter)}
                  >
                    {inf.letter}
                  </button>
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
        </div>
      ) : null}

      {mode === 'accuse' ? (
        <div className="tc-form">
          <p className="tc-muted m-0 text-sm">
            เลือกปริศนาที่คุณเชื่อว่าเป็นของคุณ — ผู้ต้องสงสัย สถานที่ และอาวุธอย่างละ 1 ใบ
            (การ์ดที่คุณเห็นอยู่แล้วเลือกไม่ได้)
          </p>
          {TC_TYPE_ORDER.map((type) => (
            <fieldset key={type} className="tc-fieldset">
              <legend>{TC_TYPE_LABEL[type]}</legend>
              <div className="tc-accuse-row">
                {cardsByTypeSorted(view.activeCardIds, type).map((card) => {
                  const blocked = visible.has(card.id);
                  return (
                    <ThirteenCluesCardFace
                      key={card.id}
                      card={card}
                      selected={picks[type] === card.id}
                      disabled={blocked}
                      tag={blocked ? 'เห็นแล้ว' : TC_COLOR_LABEL[card.color]}
                      ariaLabel={`${TC_TYPE_LABEL[type]} สี${TC_COLOR_LABEL[card.color]}${blocked ? ' (เห็นอยู่แล้ว เลือกไม่ได้)' : ''}`}
                      onClick={() => {
                        setConfirmAccuse(false);
                        setPicks((prev) => ({
                          ...prev,
                          [type]: prev[type] === card.id ? undefined : card.id,
                        }));
                      }}
                    />
                  );
                })}
              </div>
            </fieldset>
          ))}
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
                disabled={!accuseReady || !canSpend}
                onClick={() => setConfirmAccuse(true)}
              >
                กล่าวหา
              </Button>
            )}
          </div>
        </div>
      ) : null}
    </section>
  );
}
