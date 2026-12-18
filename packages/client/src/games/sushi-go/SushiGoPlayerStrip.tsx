import type { SushiGoPublicPlayer } from 'shared';
import { PlayerStatusRail } from '../../components/player-status';

type Props = {
  players: SushiGoPublicPlayer[];
  myId: string;
};

export function SushiGoPlayerStrip({ players, myId }: Props) {
  return (
    <PlayerStatusRail
      myId={myId}
      ariaLabel="สถานะผู้เล่น Sushi Go"
      seats={players.map((p) => ({
        id: p.id,
        name: p.name,
        className: p.hasPicked ? 'sg-strip__player--picked' : undefined,
        status: (
          <>
            <div className="sg-stat-line">
              {p.score} คะแนน · Maki {p.played.makiIcons} · Pudding {p.played.pudding}
            </div>
            <div className="sg-stat-line">{p.hasPicked ? 'เลือกแล้ว' : 'กำลังเลือก…'}</div>
          </>
        ),
      }))}
    />
  );
}
