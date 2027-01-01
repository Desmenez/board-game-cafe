import type { ReactNode } from 'react';
import { usePlayerDecoration } from '../../../components/game-kit';
import {
  PlayerAvatar,
  PlayerAvatarIconBadge,
  PlayerNameplate,
} from '../../../components/player-avatar';

type Props = {
  playerId: string;
  name: string;
  isMe?: boolean;
  /** A second line under the name. */
  note?: ReactNode;
  size?: number;
};

/** A player as they appear in result lists: avatar, equipped decorations and name. */
export function CamelUpPlayerTag({ playerId, name, isMe = false, note, size = 28 }: Props) {
  const deco = usePlayerDecoration(playerId);
  return (
    <span className="cu-tag">
      <span className="cu-tag__avatar">
        <PlayerAvatar playerId={playerId} name={name} size={size} decorative />
        <PlayerAvatarIconBadge iconId={deco.iconId} avatarSize={size} />
      </span>
      <span className="cu-tag__who">
        <span className="cu-tag__name">
          <PlayerNameplate
            name={name}
            nameplateId={deco.nameplateId}
            titleId={deco.titleId}
            chipId={deco.chipId}
            surface="text"
            className="min-w-0"
          />
          {isMe ? <span className="cu-tag__you">(คุณ)</span> : null}
        </span>
        {note != null ? <span className="cu-tag__note">{note}</span> : null}
      </span>
    </span>
  );
}
