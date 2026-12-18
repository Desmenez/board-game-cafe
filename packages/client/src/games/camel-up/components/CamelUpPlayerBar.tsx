import { Coins } from 'lucide-react';
import type { CamelUpPlayerView } from 'shared';
import { Badge } from '../../../components/ui';
import { PlayerStatusRail } from '../../../components/player-status';

type Props = {
  players: CamelUpPlayerView['players'];
  myId: string;
  activePlayerId: string | null;
};

export function CamelUpPlayerBar({ players, myId, activePlayerId }: Props) {
  return (
    <PlayerStatusRail
      className="camel-up-player-bar"
      myId={myId}
      ariaLabel="ลำดับผู้เล่น"
      meta="เรียงตามที่นั่ง · EP ปัจจุบัน"
      seats={players.map((p, index) => {
        const isTurn = p.id === activePlayerId;
        const isMe = p.id === myId;

        return {
          id: p.id,
          name: p.name,
          active: isTurn,
          leading: (
            <span className="text-xs font-semibold text-ink-2" aria-label={`ลำดับที่ ${index + 1}`}>
              {index + 1}
            </span>
          ),
          status: (
            <Badge size="sm" variant={isMe ? 'accent' : 'default'} aria-label={`${p.ep} EP`}>
              <Coins size={11} aria-hidden />
              {p.ep} EP
            </Badge>
          ),
        };
      })}
    />
  );
}
