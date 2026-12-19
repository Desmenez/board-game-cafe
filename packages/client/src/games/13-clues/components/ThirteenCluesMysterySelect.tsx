import { useMemo, useState } from 'react';
import {
  isValidMysterySelection,
  type ThirteenCluesAction,
  type ThirteenCluesPlayerView,
  type ThirteenCluesType,
} from 'shared';
import { WaitingBanner } from '../../../components/session-sync';
import { Button } from '../../../components/ui';
import { cn } from '../../../utils/cn';
import { TC_COLOR_LABEL, TC_TYPE_LABEL, TC_TYPE_ORDER } from '../art';
import { ThirteenCluesCardFace } from './ThirteenCluesCardFace';

type Props = {
  view: ThirteenCluesPlayerView;
  onSubmit: (action: ThirteenCluesAction) => void;
};

type Picks = Partial<Record<ThirteenCluesType, string>>;

export function ThirteenCluesMysterySelect({ view, onSubmit }: Props) {
  const me = view.players.find((p) => p.id === view.myId);
  const submitted = Boolean(me?.mysterySubmitted);
  const dealt = useMemo(() => view.you.dealtCards ?? [], [view.you.dealtCards]);
  const [picks, setPicks] = useState<Picks>({});

  const done = view.players.filter((p) => p.mysterySubmitted).length;
  const total = view.players.length;

  const ids = useMemo(() => dealt.map((c) => c.id), [dealt]);
  const complete = TC_TYPE_ORDER.every((t) => picks[t]);
  const cardIds = TC_TYPE_ORDER.map((t) => picks[t]).filter((x): x is string => Boolean(x));
  const valid = complete && isValidMysterySelection(ids, cardIds);

  const toggle = (id: string, type: ThirteenCluesType) =>
    setPicks((prev) => ({ ...prev, [type]: prev[type] === id ? undefined : id }));

  if (submitted) {
    return (
      <section className="tc-panel tc-waiting" aria-live="polite">
        <h2 className="tc-panel__title">ส่งปริศนาแล้ว</h2>
        <p className="tc-muted m-0 text-sm">
          ปริศนาที่คุณเลือกจะกลายเป็นปริศนาของผู้เล่นทางซ้าย — ทุกคนเห็น ยกเว้นเจ้าของ
        </p>
        <WaitingBanner done={done} total={total} label="เลือกปริศนาแล้ว" />
      </section>
    );
  }

  return (
    <section className="tc-panel tc-select">
      <header className="tc-panel__head">
        <div>
          <h2 className="tc-panel__title">เลือกปริศนา 3 ใบ</h2>
          <p className="tc-muted m-0 text-sm">
            จากการ์ด 5 ใบ เลือก ผู้ต้องสงสัย 1 + สถานที่ 1 + อาวุธ 1 ให้เป็นปริศนาของผู้เล่นทางซ้าย
            (ทุกคนเห็น ยกเว้นเจ้าของปริศนา) ส่วนอีก 2 ใบจะอยู่หลังฉากของคุณ
          </p>
        </div>
      </header>

      <div className="tc-select__cards" role="group" aria-label="การ์ดที่ได้รับ 5 ใบ">
        {dealt.map((card) => {
          const selected = picks[card.type] === card.id;
          return (
            <ThirteenCluesCardFace
              key={card.id}
              card={card}
              badges
              selected={selected}
              tag={TC_TYPE_LABEL[card.type]}
              onClick={() => toggle(card.id, card.type)}
              ariaLabel={`${TC_TYPE_LABEL[card.type]} สี${TC_COLOR_LABEL[card.color]}${selected ? ' (เลือกแล้ว)' : ''}`}
            />
          );
        })}
      </div>

      <ul className="tc-select__slots" aria-label="ปริศนาที่เลือก">
        {TC_TYPE_ORDER.map((type) => {
          const picked = dealt.find((c) => c.id === picks[type]);
          return (
            <li key={type} className={cn('tc-select__slot', picked && 'tc-select__slot--filled')}>
              <span>{TC_TYPE_LABEL[type]}</span>
              <strong>{picked ? `สี${TC_COLOR_LABEL[picked.color]}` : 'ยังไม่เลือก'}</strong>
            </li>
          );
        })}
      </ul>

      <div className="tc-actions-row">
        <Button
          variant="primary"
          disabled={!valid}
          onClick={() =>
            valid &&
            onSubmit({
              type: 'select-mystery',
              cardIds: [picks.person!, picks.location!, picks.weapon!],
            })
          }
        >
          ยืนยันปริศนา
        </Button>
        <WaitingBanner
          done={done}
          total={total}
          label="เลือกปริศนาแล้ว"
          className="tc-inline-banner"
        />
      </div>
    </section>
  );
}
