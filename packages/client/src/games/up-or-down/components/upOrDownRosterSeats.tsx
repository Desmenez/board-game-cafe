import type { UpOrDownPlayerView } from 'shared';
import type { RosterSeat } from '../../../components/player-roster';

export function buildUpOrDownRosterSeats(view: UpOrDownPlayerView): RosterSeat[] {
  const live = view.phase !== 'game_over';
  return view.players.map((player) => ({
    id: player.id,
    name: player.name,
    active: live && player.id === view.currentPlayerId,
    status: `มือ ${player.handCount} · ${player.columns.length}/3 คอลัมน์ · ทิ้ง ${player.discardCount}`,
    trailing: (
      <span className="uod-seat-score" aria-label={`ประมาณ ${player.projectedScore} แต้ม`}>
        {player.projectedScore}
        <small>แต้ม</small>
      </span>
    ),
  }));
}
