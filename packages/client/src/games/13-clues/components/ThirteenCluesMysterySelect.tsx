import { useMemo, useState } from 'react';
import {
  isValidMysterySelection,
  type ThirteenCluesAction,
  type ThirteenCluesPlayerView,
  type ThirteenCluesType,
} from 'shared';
import { GameCardActionModal, GameWaitingState } from '../../../components/game-shell';
import { PlayerIdentity } from '../../../components/player-avatar';
import { WaitingBanner } from '../../../components/session-sync';
import { Button } from '../../../components/ui';
import { cn } from '../../../utils/cn';
import { TC_CARD_BACK, TC_COLOR_LABEL, TC_TYPE_LABEL, TC_TYPE_ORDER } from '../art';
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

  return (
    <GameCardActionModal
      open
      onOpenChange={() => undefined}
      dismissible={false}
      titleId="tc-mystery-select-title"
      descriptionId="tc-mystery-select-desc"
      title={submitted ? 'ส่งปริศนาแล้ว' : 'เลือกปริศนา 3 ใบ'}
      description={
        submitted
          ? 'ปริศนาที่คุณเลือกจะกลายเป็นปริศนาของผู้เล่นทางซ้าย — ทุกคนเห็น ยกเว้นเจ้าของ'
          : 'จากการ์ด 5 ใบ เลือก ผู้ต้องสงสัย 1 + สถานที่ 1 + อาวุธ 1 ให้เป็นปริศนาของผู้เล่นทางซ้าย ส่วนอีก 2 ใบจะอยู่หลังฉากของคุณ'
      }
      cardSrc={TC_CARD_BACK}
      cardAlt="หลังการ์ด 13 Clues"
      cardAspectRatio="3 / 5"
      meta={`เลือกปริศนาแล้ว ${done}/${total}`}
      actors={
        me ? (
          <PlayerIdentity
            playerId={me.id}
            name={me.name}
            avatarSize={36}
            secondary={submitted ? 'รอผู้เล่นคนอื่น' : 'เลือกจากไพ่ในมือ'}
          />
        ) : null
      }
      className="tc-select-modal"
      footer={
        submitted ? (
          <Button type="button" variant="secondary" disabled>
            คุณส่งแล้ว — รอผู้เล่นคนอื่น
          </Button>
        ) : (
          <>
            <WaitingBanner
              done={done}
              total={total}
              label="เลือกปริศนาแล้ว"
              className="tc-inline-banner"
            />
            <Button
              type="button"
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
          </>
        )
      }
    >
      {submitted ? (
        <GameWaitingState progress={{ current: done, total }}>
          รอผู้เล่นคนอื่นเลือกปริศนา…
        </GameWaitingState>
      ) : (
        <>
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
                <li
                  key={type}
                  className={cn('tc-select__slot', picked && 'tc-select__slot--filled')}
                >
                  <span>{TC_TYPE_LABEL[type]}</span>
                  <strong>{picked ? `สี${TC_COLOR_LABEL[picked.color]}` : 'ยังไม่เลือก'}</strong>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </GameCardActionModal>
  );
}
