import { Volume2, VolumeX } from 'lucide-react';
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
      headerActions={
        <button
          type="button"
          aria-label={rail.sound ? 'ปิดเสียง' : 'เปิดเสียง'}
          aria-pressed={rail.sound}
          onClick={rail.mute}
        >
          {rail.sound ? <Volume2 size={18} /> : <VolumeX size={18} />}
        </button>
      }
    />
  );
}
