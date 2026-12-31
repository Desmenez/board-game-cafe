import { useDroppable } from '@dnd-kit/core';
import { Check, EyeOff, Footprints, Plane } from 'lucide-react';
import type { FugitiveHideoutView } from 'shared';
import { sprintValue } from 'shared';
import { flyAnchor } from '../../../components/game-kit';
import { FUGITIVE_HIDDEN_ANCHOR, fugitiveSlotAnchor } from '../lib/fugitiveAnchors';
import {
  FUGITIVE_DROP_HIDEOUT,
  FUGITIVE_DROP_SPRINT,
  tryStageHideout,
  type StagingState,
} from '../lib/fugitivePlacement';
import { FugitiveCardFace } from './FugitiveCardFace';

export type FugitiveStagingProps = {
  staging: StagingState;
  lastHideoutValue: number;
  /** A hand card is being dragged. */
  dragging: boolean;
  /** The card being dragged or picked in the hand, if any. */
  heldCard: number | null;
  onZone: (zone: 'hideout' | 'sprint') => void;
  onUnstage: (card: number) => void;
};

type Props = {
  hideouts: FugitiveHideoutView[];
  gameOver: boolean;
  /** Hideouts the Marshal has only just found: they turn over. */
  freshValues: ReadonlySet<number>;
  /** Set while the Fugitive may place: the next place on the trail takes cards. */
  staging?: FugitiveStagingProps;
};

/** Face-down sprint cards all look alike: show a few, and give the count in the tag. */
const MAX_HIDDEN_PEEKS = 3;

type SlotState = 'start' | 'escape' | 'caught' | 'own' | 'shown' | 'hidden';

function slotState(slot: FugitiveHideoutView, gameOver: boolean): SlotState {
  if (slot.value === 0) return 'start';
  if (slot.value === 42) return 'escape';
  if (slot.revealed) return 'caught';
  if (slot.value === undefined) return 'hidden';
  return gameOver ? 'shown' : 'own';
}

function SlotTag({ state, sprints }: { state: SlotState; sprints: number }) {
  const sprintNote =
    sprints > 0 ? (
      <span className="fug-slot__sprint-count" aria-label={`Sprint ${sprints} ใบ`}>
        <Footprints size={11} aria-hidden />
        {sprints}
      </span>
    ) : null;

  switch (state) {
    case 'start':
      return <span className="fug-slot__tag">เริ่ม</span>;
    case 'escape':
      return (
        <span className="fug-slot__tag" data-tone="escape">
          <Plane size={11} aria-hidden />
          หนี
        </span>
      );
    case 'caught':
      return (
        <span className="fug-slot__tag" data-tone="caught">
          <Check size={11} strokeWidth={3} aria-hidden />
          เจอแล้ว
        </span>
      );
    case 'own':
      return (
        <span className="fug-slot__tag">
          <EyeOff size={11} aria-hidden />
          ซ่อนอยู่
        </span>
      );
    case 'shown':
      return <span className="fug-slot__tag">รอด</span>;
    default:
      return <span className="fug-slot__tag">? {sprintNote}</span>;
  }
}

function HideoutSlot({
  slot,
  gameOver,
  fresh,
}: {
  slot: FugitiveHideoutView;
  gameOver: boolean;
  fresh: boolean;
}) {
  const state = slotState(slot, gameOver);
  const sprints = slot.sprintValues ?? [];
  const hiddenSprints = sprints.length === 0 ? slot.sprintCount : 0;

  return (
    <li className="fug-slot" data-state={state} data-fresh={fresh || undefined}>
      {sprints.length > 0 || hiddenSprints > 0 ? (
        <div className="fug-slot__sprints">
          {sprints.map((value, index) => (
            <FugitiveCardFace key={`${value}-${index}`} value={value} />
          ))}
          {Array.from({ length: Math.min(hiddenSprints, MAX_HIDDEN_PEEKS) }, (_, index) => (
            <FugitiveCardFace key={index} faceDown />
          ))}
        </div>
      ) : null}
      <div className="fug-slot__card" {...flyAnchor(fugitiveSlotAnchor(slot.instanceId))}>
        <FugitiveCardFace value={slot.value} />
      </div>
      <SlotTag state={state} sprints={hiddenSprints} />
    </li>
  );
}

/** The next place on the trail: a hideout, and sprint cards tucked behind it. */
function StagingSlot({
  staging,
  lastHideoutValue,
  dragging,
  heldCard,
  onZone,
  onUnstage,
}: FugitiveStagingProps) {
  const hideoutDrop = useDroppable({ id: FUGITIVE_DROP_HIDEOUT });
  const sprintDrop = useDroppable({ id: FUGITIVE_DROP_SPRINT });
  const fits =
    heldCard === null ? null : tryStageHideout(lastHideoutValue, heldCard, staging.sprints).ok;
  const held = heldCard !== null;

  return (
    <li className="fug-slot fug-slot--next" data-held={held || undefined}>
      <button
        type="button"
        ref={sprintDrop.setNodeRef}
        className="fug-drop fug-drop--sprint"
        data-over={(sprintDrop.isOver && dragging) || undefined}
        onClick={() => onZone('sprint')}
        aria-label="ใช้การ์ดที่เลือกเป็น Sprint"
      >
        Sprint
      </button>
      {staging.sprints.length > 0 ? (
        <div className="fug-slot__sprints">
          {staging.sprints.map((card) => (
            <button
              key={card}
              type="button"
              className="fug-slot__staged-sprint"
              onClick={() => onUnstage(card)}
              aria-label={`คืน Sprint ${card} (+${sprintValue(card)}) เข้ามือ`}
            >
              <FugitiveCardFace value={card} />
              <span className="fug-slot__plus">+{sprintValue(card)}</span>
            </button>
          ))}
        </div>
      ) : null}
      {staging.hideout !== null ? (
        <button
          type="button"
          ref={hideoutDrop.setNodeRef}
          className="fug-slot__card fug-slot__staged"
          onClick={() => onUnstage(staging.hideout!)}
          aria-label={`คืน Hideout ${staging.hideout} เข้ามือ`}
        >
          <FugitiveCardFace value={staging.hideout} />
        </button>
      ) : (
        <button
          type="button"
          ref={hideoutDrop.setNodeRef}
          className="fug-drop fug-drop--hideout"
          data-over={(hideoutDrop.isOver && dragging) || undefined}
          data-fits={fits ?? undefined}
          onClick={() => onZone('hideout')}
          aria-label="วางการ์ดที่เลือกเป็น Hideout ใหม่"
        >
          {fits === false ? 'ไกลไป' : 'Hideout'}
        </button>
      )}
      <span className="fug-slot__tag" data-tone="next">
        ที่ถัดไป
      </span>
    </li>
  );
}

/** Every hideout so far, in the order it was placed, from 0 towards 42. */
export function FugitiveTrail({ hideouts, gameOver, freshValues, staging }: Props) {
  const placed = hideouts.filter((slot) => slot.value !== 0).length;
  const hidden = hideouts.filter((slot) => !slot.revealed).length;

  return (
    <section className="fug-panel fug-trail" aria-label="เส้นทางหลบหนี">
      <header className="fug-panel__head">
        <h2 className="fug-panel__title">เส้นทางหลบหนี</h2>
        <span className="fug-trail__stat">Hideout {placed} ใบ</span>
        <span className="fug-trail__stat" data-tone="hidden" {...flyAnchor(FUGITIVE_HIDDEN_ANCHOR)}>
          <EyeOff size={12} aria-hidden />
          ยังไม่เจอ {gameOver ? 0 : hidden}
        </span>
      </header>
      <ol className="fug-trail__slots">
        {hideouts.map((slot) => (
          <HideoutSlot
            key={slot.instanceId}
            slot={slot}
            gameOver={gameOver}
            fresh={slot.value !== undefined && freshValues.has(slot.value)}
          />
        ))}
        {staging ? <StagingSlot {...staging} /> : null}
      </ol>
    </section>
  );
}
