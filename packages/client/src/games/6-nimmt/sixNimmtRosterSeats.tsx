import type { SixNimmtPlayerView } from 'shared';
import type { RosterSeat } from '../../components/player-roster';
import { SIX_NIMMT_BULLHEAD } from './art';

export function sixNimmtRailMeta(view: SixNimmtPlayerView): string {
  if (view.phase === 'game_over') return 'เกมจบแล้ว';
  if (view.phase === 'round_end') {
    const waiting = view.players.filter((player) => !view.roundAcks.includes(player.id)).length;
    return waiting > 0 ? `จบรอบ · รอ ${waiting} คน` : `จบรอบ ${view.roundNo}`;
  }
  if (view.phase === 'choose_row') {
    const name = view.players.find((player) => player.id === view.choosingPlayerId)?.name ?? '…';
    return `รอ ${name} เลือกแถว`;
  }
  const placed = view.players.filter((player) => player.hasSelected).length;
  return `วางแล้ว ${placed}/${view.players.length} · ตา ${view.turnNo}/10`;
}

function seatStatus(view: SixNimmtPlayerView, playerId: string): string {
  const player = view.players.find((seat) => seat.id === playerId);
  if (!player) return '';
  if (view.phase === 'game_over') return `${player.totalPenalty} หัววัว`;
  if (view.phase === 'round_end') {
    return view.roundAcks.includes(player.id) ? 'รับทราบแล้ว' : 'รอยืนยันจบรอบ';
  }
  if (view.phase === 'choose_row') {
    return player.id === view.choosingPlayerId ? 'กำลังเลือกแถว' : 'รอเลือกแถว';
  }
  if (view.pendingQueue.length > 0) return 'กำลังลงไพ่';
  if (player.hasSelected) {
    if (player.id === view.myId && view.mySelectedCard != null) {
      return `วางแล้ว · ${view.mySelectedCard}`;
    }
    return 'วางแล้ว';
  }
  return 'ยังไม่วาง';
}

export function buildSixNimmtRosterSeats(view: SixNimmtPlayerView): RosterSeat[] {
  const selecting = view.phase === 'select_card' && view.pendingQueue.length === 0;
  return view.players.map((player, index) => {
    const choosing = view.phase === 'choose_row' && player.id === view.choosingPlayerId;
    const placed = selecting && player.hasSelected;
    const waiting = selecting && !player.hasSelected;
    return {
      id: player.id,
      name: player.name,
      active: choosing,
      leading: <span aria-hidden>{index + 1}</span>,
      badges: (
        <span className="sn-seat-stats">
          <span className="sn-seat-stats__score">
            <img src={SIX_NIMMT_BULLHEAD} alt="" aria-hidden />
            {player.totalPenalty} หัววัว
          </span>
          <span>รอบนี้ +{player.roundPenalty}</span>
          <span>มือ {player.handCount}</span>
        </span>
      ),
      status: (
        <span className={waiting ? 'sn-seat-status sn-seat-status--wait' : 'sn-seat-status'}>
          {seatStatus(view, player.id)}
        </span>
      ),
      compact: (
        <span className="sn-seat-compact">
          <img src={SIX_NIMMT_BULLHEAD} alt="" aria-hidden />
          {player.totalPenalty}
          {placed ? ' ✓' : waiting ? ' …' : ''}
        </span>
      ),
    };
  });
}
