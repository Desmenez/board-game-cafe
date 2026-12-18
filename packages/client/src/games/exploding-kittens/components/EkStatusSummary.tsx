import type { ExplodingKittensPlayerView } from 'shared';
import { PlayerStatusRail } from '../../../components/player-status';
import { buildEkPlayerRosterSeats } from './ekPlayerRosterSeats';

export function EkStatusSummary({ gs, myId }: { gs: ExplodingKittensPlayerView; myId: string }) {
  return (
    <PlayerStatusRail
      myId={myId}
      ariaLabel="ลำดับผู้เล่นรอบโต๊ะ"
      seats={buildEkPlayerRosterSeats(gs)}
    />
  );
}
