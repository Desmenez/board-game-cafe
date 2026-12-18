import type { HuesAndCuesPlayerView } from 'shared';
import { PlayerStatusRail } from '../../../components/player-status';
import { buildHuesRosterSeats } from './huesRosterSeats';

type Props = {
  gs: HuesAndCuesPlayerView;
  myId: string;
};

/** ลำดับผู้เล่น — shared player status rail */
export function HuesPlayerOrderStrip({ gs, myId }: Props) {
  return (
    <PlayerStatusRail
      myId={myId}
      ariaLabel="ลำดับผู้เล่น Hues and Cues"
      meta="เรียงตามรอบโต๊ะ · ผู้ใบ้ = ผู้ให้คำใบ้ในรอบนี้"
      seats={buildHuesRosterSeats(gs)}
    />
  );
}
