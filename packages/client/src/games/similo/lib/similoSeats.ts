import type { SimiloPlayerSeat, SimiloPlayerView } from 'shared';

export type SimiloSeatInfo = {
  player: SimiloPlayerSeat;
  isMe: boolean;
  /** Everyone is waiting for this player. */
  active: boolean;
  status: string;
  /** Has locked in this round's removals. */
  confirmed: boolean;
  /** The clue giver can look at this guesser's marks on the board. */
  viewable: boolean;
  viewing: boolean;
};

/**
 * One line per player: what they are doing this step. Other guessers' picks are only
 * spelled out in team mode, where the whole table has to agree on them.
 */
export function buildSimiloSeats(
  gs: SimiloPlayerView,
  myId: string,
  viewedGuesserId: string | null,
): SimiloSeatInfo[] {
  const iAmClueGiver = gs.myRole === 'clue_giver';
  const terminal = gs.phase === 'game_over' || gs.phase === 'aborted';
  const guessers = gs.discussGuessers ?? [];

  return gs.players.map((player) => {
    const isMe = player.id === myId;
    const base = { player, isMe, confirmed: false, viewable: false, viewing: false };

    if (player.role === 'clue_giver') {
      const active = gs.phase === 'play_clue';
      return {
        ...base,
        active,
        status: active ? 'กำลังเลือกคำใบ้' : terminal ? 'คนใบ้' : 'คนใบ้ · รอคนทาย',
      };
    }

    if (player.eliminated) {
      return { ...base, active: false, status: 'ตกรอบ' };
    }

    const mine = guessers.find((guesser) => guesser.id === player.id);
    // Nothing to look at until this guesser has marked a card.
    const viewable =
      iAmClueGiver &&
      !terminal &&
      mine != null &&
      (gs.phase === 'discuss' || mine.eliminatedIndices.length > 0);
    const viewing = viewable && viewedGuesserId === player.id;

    if (gs.phase !== 'discuss' || !mine) {
      return {
        ...base,
        viewable,
        viewing,
        active: false,
        status: terminal ? 'คนทาย' : 'คนทาย · รอคำใบ้',
      };
    }

    if (mine.confirmed) {
      return { ...base, viewable, viewing, active: false, confirmed: true, status: 'ยืนยันแล้ว' };
    }

    const showPicks = gs.gameMode === 'team' || iAmClueGiver || isMe;
    let status = 'กำลังเลือก';
    if (showPicks) {
      const labels = mine.picks
        .map((index) => gs.grid[index]?.label)
        .filter((label): label is string => Boolean(label));
      status =
        gs.gameMode === 'team' && labels.length > 0
          ? `เลือก ${labels.join(', ')}`
          : `เลือก ${mine.picks.length}/${gs.removalsRequired}`;
    }
    return { ...base, viewable, viewing, active: true, status };
  });
}
