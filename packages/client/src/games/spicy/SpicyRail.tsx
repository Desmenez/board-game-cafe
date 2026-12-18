import { GameSoundButton } from '../../components/game-motion/GameSoundButton';
import type { SpicyPlayerView } from 'shared';
import { PlayerStatusRail } from '../../components/player-status';
import { buildSpicyRosterSeats } from './components/spicyRosterSeats';
import type { useSpicyMotion } from './useSpicyMotion';

export function SpicyRail({
  rail,
  view,
  myId,
}: {
  rail: ReturnType<typeof useSpicyMotion>;
  view: SpicyPlayerView;
  myId: string;
}) {
  return (
    <PlayerStatusRail
      ref={rail.ref}
      seats={buildSpicyRosterSeats(view)}
      myId={myId}
      storageKey="spicy.small"
      ariaLabel="สถานะผู้เล่น"
      headerActions={<GameSoundButton sound={rail.sound} mute={rail.mute} />}
    />
  );
}
