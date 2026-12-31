import { ShieldOff } from 'lucide-react';
import type { CsFilesCardDef, CsFilesPlayerView, CsFilesSeatView } from 'shared';
import { flyAnchor, usePlayerDecoration } from '../../../components/game-kit';
import {
  PlayerAvatar,
  PlayerAvatarIconBadge,
  PlayerNameplate,
} from '../../../components/player-avatar';
import { csFilesBadgeAnchor, csFilesSuspectAnchor } from '../lib/csFilesAnchors';
import { type CsFilesCardKind, type CsFilesPick } from '../lib/csFilesCards';
import { CS_FILES_KNOWN_LABEL, csFilesKnownTag } from '../lib/csFilesSeats';
import { CS_FILES_BADGE_URL } from '../lib/roleMeta';
import { CsFilesCard } from './CsFilesCard';

/** A pair is being chosen on the boards: the murderer's answer or an accusation. */
export type CsFilesPicking = {
  pick: CsFilesPick;
  /** Boards the pair may come from. */
  canPickFrom: (seatId: string) => boolean;
  onPick: (seatId: string, kind: CsFilesCardKind, cardId: string) => void;
  actionLabel: string;
};

type Props = {
  gameState: CsFilesPlayerView;
  myId: string;
  /** Tapping a card rules it out for the viewer (or puts it back). */
  onTogglePin?: (cardId: string) => void;
  picking?: CsFilesPicking | null;
  /** What the murderer has selected so far, shown to the accomplice. */
  draft?: { evidenceCardId: string | null; meansCardId: string | null } | null;
};

const AVATAR = 32;

function SuspectBoard({
  seat,
  gameState: gs,
  myId,
  onTogglePin,
  picking,
  draft,
}: Props & { seat: CsFilesSeatView }) {
  const deco = usePlayerDecoration(seat.id);
  const isMe = seat.id === myId;
  const known = csFilesKnownTag(gs, seat.id);
  const speaking = gs.phase === 'investigation' && gs.currentSpeakerId === seat.id;
  const pickable = picking ? picking.canPickFrom(seat.id) : false;
  const chosenFrom = picking?.pick.ownerId === seat.id;
  // Picking on your own board is choosing the answer, not accusing yourself.
  const accused = chosenFrom && !isMe;
  const cardPins = gs.cardPins ?? {};
  const solution = gs.solution && gs.solution.ownerId === seat.id ? gs.solution : null;
  const drafted = draft && gs.murdererId === seat.id ? draft : null;

  const renderCard = (card: CsFilesCardDef, kind: CsFilesCardKind) => {
    const pinners = cardPins[card.id] ?? [];
    const iPinned = pinners.some((pinner) => pinner.id === myId);
    const isSolution =
      solution != null &&
      (kind === 'evidence' ? solution.evidenceCardId : solution.meansCardId) === card.id;
    const picked =
      chosenFrom &&
      (kind === 'evidence' ? picking?.pick.evidenceId : picking?.pick.meansId) === card.id;
    const isDrafted =
      drafted != null &&
      (kind === 'evidence' ? drafted.evidenceCardId : drafted.meansCardId) === card.id;

    let onPress: (() => void) | undefined;
    let actionLabel: string | undefined;
    if (picking) {
      if (pickable) {
        onPress = () => picking.onPick(seat.id, kind, card.id);
        actionLabel = picking.actionLabel;
      }
    } else if (onTogglePin) {
      onPress = () => onTogglePin(card.id);
      actionLabel = iPinned ? 'เลิกตัดออก' : 'ตัดออก';
    }

    return (
      <li key={card.id}>
        <CsFilesCard
          card={card}
          kind={kind}
          solution={isSolution}
          picked={picked}
          drafted={isDrafted}
          pinners={pinners}
          iPinned={iPinned}
          disabled={picking != null && !pickable}
          actionLabel={actionLabel}
          onPress={onPress}
        />
      </li>
    );
  };

  return (
    <section
      className="csf-suspect"
      data-speaking={speaking || undefined}
      data-known={known ?? undefined}
      data-accused={accused || undefined}
      data-dim={(picking != null && !pickable) || undefined}
      aria-label={`การ์ดของ ${seat.name}`}
      {...flyAnchor(csFilesSuspectAnchor(seat.id))}
    >
      <header className="csf-suspect__head">
        <span className="csf-suspect__avatar">
          <PlayerAvatar playerId={seat.id} name={seat.name} size={AVATAR} decorative />
          <PlayerAvatarIconBadge iconId={deco.iconId} avatarSize={AVATAR} />
        </span>
        <h3 className="csf-suspect__name">
          <PlayerNameplate
            name={seat.name}
            nameplateId={deco.nameplateId}
            titleId={deco.titleId}
            chipId={deco.chipId}
            surface="text"
            className="min-w-0"
          />
          {isMe ? <span className="csf-suspect__you">(คุณ)</span> : null}
        </h3>
        {known ? (
          <span className="csf-tag" data-tone={known === 'witness' ? 'good' : 'evil'}>
            {CS_FILES_KNOWN_LABEL[known]}
          </span>
        ) : null}
        <span className="csf-suspect__badge" {...flyAnchor(csFilesBadgeAnchor(seat.id))}>
          {seat.hasBadge ? (
            <img src={CS_FILES_BADGE_URL} alt="มีสิทธิ์ไขคดี" title="มีสิทธิ์ไขคดี" />
          ) : (
            <span className="csf-suspect__spent" title="หมดสิทธิ์ไขคดี">
              <ShieldOff size={16} aria-hidden />
              <span className="sr-only">หมดสิทธิ์ไขคดี</span>
            </span>
          )}
        </span>
      </header>
      <ul className="csf-suspect__row" aria-label="หลักฐาน">
        {seat.brownCards.map((card) => renderCard(card, 'evidence'))}
      </ul>
      <ul className="csf-suspect__row" aria-label="วิธีฆ่า">
        {seat.blueCards.map((card) => renderCard(card, 'means'))}
      </ul>
    </section>
  );
}

/**
 * Every suspect's eight cards. The viewer's own board comes first. Tapping a card rules
 * it out, or, while a pair is being chosen, selects it.
 */
export function CsFilesSuspects(props: Props) {
  const { gameState: gs, myId } = props;
  const suspects = gs.seats.filter((seat) => seat.id !== gs.forensicId);
  // While the accomplice watches the murderer choose, that board leads.
  const lead = props.draft !== undefined && props.draft !== null ? gs.murdererId : null;
  const rank = (id: string) => (id === lead ? 0 : id === myId ? 1 : 2);
  const ordered = [...suspects].sort((a, b) => rank(a.id) - rank(b.id));

  return (
    <div className="csf-suspects" data-picking={props.picking != null || undefined}>
      {ordered.map((seat) => (
        <SuspectBoard key={seat.id} seat={seat} {...props} />
      ))}
    </div>
  );
}
