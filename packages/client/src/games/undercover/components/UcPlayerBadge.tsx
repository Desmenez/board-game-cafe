import { usePlayerDecoration } from '../../../components/game-kit';
import {
  PlayerAvatar,
  PlayerAvatarIconBadge,
  PlayerNameplate,
} from '../../../components/player-avatar';

type Props = {
  playerId: string;
  name: string;
  /** Avatar edge in px. */
  size?: number;
  isMe?: boolean;
};

/** A player as avatar over name, with the decorations they have equipped. */
export function UcPlayerBadge({ playerId, name, size = 56, isMe = false }: Props) {
  const deco = usePlayerDecoration(playerId);
  return (
    <span className="uc-badge">
      <span className="uc-badge__avatar">
        <PlayerAvatar playerId={playerId} name={name} size={size} decorative />
        <PlayerAvatarIconBadge iconId={deco.iconId} avatarSize={size} />
      </span>
      <span className="uc-badge__name">
        <PlayerNameplate
          name={name}
          nameplateId={deco.nameplateId}
          titleId={deco.titleId}
          chipId={deco.chipId}
          surface="text"
          className="min-w-0"
        />
        {isMe ? <span className="uc-badge__you">(คุณ)</span> : null}
      </span>
    </span>
  );
}
