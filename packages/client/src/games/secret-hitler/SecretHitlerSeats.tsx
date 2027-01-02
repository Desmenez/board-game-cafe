import type { SecretHitlerPlayerView } from 'shared';
import {
  NameplateFrameVideo,
  PlayerAvatar,
  PlayerAvatarIconBadge,
  PlayerNameplate,
} from '../../components/player-avatar';
import { flyAnchor, seatAnchor, usePlayerDecoration } from '../../components/game-kit';
import { cn } from '../../utils/cn';

type SeatPlayer = SecretHitlerPlayerView['players'][number];

type Props = {
  players: SeatPlayer[];
  myId: string;
  phase: SecretHitlerPlayerView['phase'];
  selectedId: string | null;
  eligibleIds: string[];
  onSelect: (id: string) => void;
};

const AVATAR = 28;

function badgeFor(p: SeatPlayer, phase: Props['phase']): { text: string; kind: string }[] {
  const badges: { text: string; kind: string }[] = [];
  if (!p.alive) {
    badges.push({ text: 'ตาย', kind: 'dead' });
    return badges;
  }
  if (p.isPresident) badges.push({ text: 'ประธานาธิบดี', kind: 'pres' });
  else if (p.isPresidentialCandidate) badges.push({ text: 'ผู้สมัครประธานฯ', kind: 'pres' });
  if (p.isChancellor) badges.push({ text: 'นายกฯ', kind: 'canc' });
  else if (p.isChancellorNominee) badges.push({ text: 'ผู้สมัครนายกฯ', kind: 'canc' });
  if (p.previouslyElectedPresident) badges.push({ text: 'เคยเป็นประธานฯ', kind: 'term' });
  if (p.previouslyElectedChancellor) badges.push({ text: 'เคยเป็นนายกฯ', kind: 'term' });
  if (p.confirmedNotHitler) badges.push({ text: 'ไม่ใช่ฮิตเลอร์', kind: 'safe' });
  if (phase === 'election' && p.hasVoted) badges.push({ text: 'โหวตแล้ว', kind: 'vote' });
  if (phase === 'election' && !p.hasVoted) badges.push({ text: 'ยังไม่โหวต', kind: 'vote' });
  if (phase === 'election_reveal' && p.vote != null)
    badges.push({ text: p.vote ? 'Ja!' : 'Nein', kind: 'vote' });
  return badges;
}

function SeatCard({
  player,
  myId,
  phase,
  selected,
  eligible,
  choosing,
  onSelect,
}: {
  player: SeatPlayer;
  myId: string;
  phase: Props['phase'];
  selected: boolean;
  eligible: boolean;
  /** Someone is being picked: only the seats that can be picked stand out. */
  choosing: boolean;
  onSelect: () => void;
}) {
  const deco = usePlayerDecoration(player.id);
  const isMe = player.id === myId;
  const badges = badgeFor(player, phase);
  const interactive = eligible;

  const body = (
    <>
      {deco.framed ? <NameplateFrameVideo nameplateId={deco.nameplateId} /> : null}
      <span className="sh-seat__avatar">
        <PlayerAvatar playerId={player.id} name={player.name} size={AVATAR} decorative />
        <PlayerAvatarIconBadge iconId={deco.iconId} avatarSize={AVATAR} />
      </span>
      <span className="sh-seat__meta">
        <span className="sh-seat__who">
          <PlayerNameplate
            name={player.name}
            nameplateId={deco.nameplateId}
            titleId={deco.titleId}
            chipId={deco.chipId}
            surface="text"
            className="sh-seat__name"
          />
          {isMe ? <span className="sh-seat__you">(คุณ)</span> : null}
        </span>
        {badges.length > 0 ? (
          <span className="sh-seat__badges">
            {badges.map((b) => (
              <span key={`${b.kind}-${b.text}`} className={cn('sh-badge', `sh-badge--${b.kind}`)}>
                {b.text}
              </span>
            ))}
          </span>
        ) : null}
      </span>
    </>
  );

  const shared = {
    className: cn(
      'sh-seat',
      deco.framed && 'sh-seat--framed',
      deco.framed && deco.frame.className,
      !player.alive && 'sh-seat--dead',
      eligible && 'sh-seat--target',
      choosing && !eligible && 'sh-seat--idle',
      selected && 'sh-seat--picked',
    ),
    style: deco.framed ? deco.frame.style : undefined,
    ...flyAnchor(seatAnchor(player.id)),
    'data-active':
      !choosing && (player.isPresidentialCandidate || player.isPresident) ? true : undefined,
    'aria-pressed': interactive ? selected : undefined,
  };

  if (interactive) {
    return (
      <button type="button" {...shared} onClick={onSelect}>
        {body}
      </button>
    );
  }
  return <div {...shared}>{body}</div>;
}

/** Compact seat grid — fits 5–10 players without horizontal page scroll. */
export function SecretHitlerSeats({
  players,
  myId,
  phase,
  selectedId,
  eligibleIds,
  onSelect,
}: Props) {
  const count = players.length;
  const cols = count <= 5 ? Math.min(count, 5) : count <= 8 ? 4 : 5;

  return (
    <ul
      className="sh-seats"
      style={{ ['--sh-seat-cols' as string]: String(cols) }}
      aria-label="ผู้เล่น Secret Hitler"
    >
      {players.map((p) => {
        const eligible = eligibleIds.includes(p.id);
        return (
          <li key={p.id} className="sh-seats__cell">
            <SeatCard
              player={p}
              myId={myId}
              phase={phase}
              selected={selectedId === p.id}
              eligible={eligible}
              choosing={eligibleIds.length > 0}
              onSelect={() => onSelect(p.id)}
            />
          </li>
        );
      })}
    </ul>
  );
}
