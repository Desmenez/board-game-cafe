import { useDroppable } from '@dnd-kit/core';
import { Skull } from 'lucide-react';
import { type SkullPublicSeat, type SkullPublicStackDisc } from 'shared';
import { PlayerAvatar } from '../../../components/player-avatar';
import { cn } from '../../../utils/cn';
import { skullCoasterUrl, skullMatUrl } from '../art';

export const SKULL_PLACE_DROP_ID = 'skull-place-zone';

type Props = {
  seats: SkullPublicSeat[];
  myId: string;
  activePlayerId: string | null;
  challengerId: string | null;
  legalFlipOwnerIds: string[];
  /** The viewer may put a disc on their own mat now. */
  canPlace: boolean;
  isDragging: boolean;
  onFlipOwner: (ownerId: string) => void;
};

function discSrc(disc: SkullPublicStackDisc) {
  return skullCoasterUrl(disc.color, {
    faceUp: disc.faceUp,
    face: disc.face,
    isLastChance: disc.isLastChance,
  });
}

function discLabel(disc: SkullPublicStackDisc) {
  if (!disc.faceUp) return '';
  if (disc.face === 'skull') return 'skull';
  if (disc.face === 'flower') return 'ดอกไม้';
  return '';
}

/** Face-down stay stacked; face-up fan out so each reveal is readable. */
function MatStack({ stack }: { stack: SkullPublicStackDisc[] }) {
  const faceDown = stack.filter((d) => !d.faceUp);
  const faceUp = stack.filter((d) => d.faceUp);

  return (
    <div className="skull-stack" aria-hidden={stack.length === 0}>
      <div className="skull-stack__pile">
        {faceDown.map((disc, i) => (
          <img
            key={disc.id}
            src={discSrc(disc)}
            alt=""
            className="skull-stack__down"
            style={{ transform: `translate(${i * 7}%, ${-i * 2.5}%)`, zIndex: i + 1 }}
            loading="lazy"
          />
        ))}
      </div>

      {faceUp.map((disc, i) => {
        const n = faceUp.length;
        const t = i - (n - 1) / 2;
        const isLatest = i === n - 1;
        return (
          <img
            key={disc.id}
            src={discSrc(disc)}
            alt={discLabel(disc)}
            title={discLabel(disc)}
            className="skull-stack__up"
            data-latest={isLatest}
            style={{
              transform: `translate(calc(-50% + ${t * 42}%), ${6 + Math.abs(t) * 2}%) rotate(${t * 10}deg)${
                isLatest ? ' scale(1.06)' : ''
              }`,
              zIndex: 20 + i,
            }}
            loading="lazy"
          />
        );
      })}
    </div>
  );
}

function SeatMat({
  seat,
  isMe,
  isActive,
  isChallenger,
  canFlip,
  dropRef,
  dropState,
  onFlip,
}: {
  seat: SkullPublicSeat;
  isMe: boolean;
  isActive: boolean;
  isChallenger: boolean;
  canFlip: boolean;
  dropRef?: (el: HTMLElement | null) => void;
  dropState?: 'ready' | 'dragging' | 'over';
  onFlip: () => void;
}) {
  const tag = seat.eliminated
    ? 'คัดออก'
    : dropState === 'over'
      ? 'วางที่นี่'
      : dropState === 'dragging'
        ? 'ลากมาวางบนวง'
        : seat.matAside
          ? 'ผ่านแล้ว'
          : null;

  return (
    <div
      ref={dropRef}
      className="skull-mat"
      data-me={isMe}
      data-active={isActive && !seat.eliminated}
      data-challenger={isChallenger && !seat.eliminated}
      data-aside={seat.matAside && !seat.eliminated}
      data-out={seat.eliminated}
      data-flip={canFlip}
      data-drop={dropState}
    >
      <div className="skull-mat__board">
        <PlayerAvatar
          playerId={seat.id}
          name={seat.name}
          size={28}
          decorative
          className="skull-mat__avatar"
        />
        <button
          type="button"
          className="skull-mat__btn"
          disabled={!canFlip}
          onClick={onFlip}
          aria-label={canFlip ? `พลิกดิสก์บนของ ${seat.name}` : `เสื่อของ ${seat.name}`}
        >
          <img
            src={skullMatUrl(seat.color, seat.wins)}
            alt=""
            className="skull-mat__img"
            loading="lazy"
          />
          {seat.eliminated ? null : <MatStack stack={seat.stack} />}
          {canFlip ? (
            <span className="skull-mat__flip">
              <Skull size={13} aria-hidden />
              แตะเพื่อพลิก
            </span>
          ) : null}
        </button>
      </div>
      <span className="skull-mat__name" title={seat.name}>
        {seat.name}
        {isMe ? <small> (คุณ)</small> : null}
      </span>
      <span className="skull-mat__tag">{tag ?? '\u00a0'}</span>
    </div>
  );
}

export function SkullTable({
  seats,
  myId,
  activePlayerId,
  challengerId,
  legalFlipOwnerIds,
  canPlace,
  isDragging,
  onFlipOwner,
}: Props) {
  const { setNodeRef, isOver } = useDroppable({ id: SKULL_PLACE_DROP_ID, disabled: !canPlace });

  return (
    <div className={cn('skull-mats', seats.length > 4 && 'skull-mats--many')}>
      {seats.map((s) => {
        const mine = s.id === myId;
        return (
          <SeatMat
            key={s.id}
            seat={s}
            isMe={mine}
            isActive={s.id === activePlayerId}
            isChallenger={s.id === challengerId}
            canFlip={legalFlipOwnerIds.includes(s.id)}
            dropRef={mine ? setNodeRef : undefined}
            dropState={
              mine && canPlace ? (isOver ? 'over' : isDragging ? 'dragging' : 'ready') : undefined
            }
            onFlip={() => onFlipOwner(s.id)}
          />
        );
      })}
    </div>
  );
}
