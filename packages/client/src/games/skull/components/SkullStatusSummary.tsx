import type { SkullPlayerView } from 'shared';
import { PlayerStatusRail } from '../../../components/player-status';
import { buildSkullRosterSeats } from './skullRosterSeats';

type Props = {
  view: SkullPlayerView;
  myId: string;
};

export function SkullStatusSummary({ view, myId }: Props) {
  const active = view.seats.filter((s) => !s.eliminated).length;
  const titleParts = [`ผู้เล่น · ${active} คน`, `รอบ ${view.round}`];
  if (view.phase === 'bidding' || view.phase === 'challenge') {
    titleParts.push(`บิด ${view.currentBid}`);
  }
  if (view.phase === 'challenge') {
    titleParts.push(`พลิก ${view.flippedCount}/${view.currentBid}`);
  }

  return (
    <PlayerStatusRail
      myId={myId}
      ariaLabel="สถานะผู้เล่น Skull"
      meta={titleParts.slice(1).join(' · ')}
      seats={buildSkullRosterSeats(view)}
      footer={
        view.lastEvent ? (
          <p className="skull-roster-event" role="status">
            {view.lastEvent}
          </p>
        ) : null
      }
    />
  );
}
