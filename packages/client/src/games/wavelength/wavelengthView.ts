import type { WavelengthPlayerView, WavelengthTeam } from 'shared';

export const WL_TEAM_LABEL: Record<WavelengthTeam, string> = {
  orange: 'ทีมส้ม',
  purple: 'ทีมม่วง',
};

export function wlOtherTeam(team: WavelengthTeam): WavelengthTeam {
  return team === 'orange' ? 'purple' : 'orange';
}

/** The shared needle of team play. */
export const WL_NEEDLE_RED = '#e23b3b';

/**
 * One needle colour per seat in "everyone guesses" play. Game art, like the dial:
 * twelve hues that stay apart on both the closed screen and the open face.
 */
const WL_SEAT_NEEDLES = [
  '#e23b3b',
  '#2f7bf0',
  '#12a15a',
  '#e08a12',
  '#8b4fe0',
  '#0f9bb5',
  '#e0489a',
  '#7a8f18',
  '#b8502a',
  '#4b5fd6',
  '#14a08c',
  '#a13d6a',
] as const;

export function wlSeatNeedleColor(seatIndex: number): string {
  return WL_SEAT_NEEDLES[Math.max(0, seatIndex) % WL_SEAT_NEEDLES.length]!;
}

/** Flight anchors on the table. */
export const wlAnchor = {
  /** The tip of a needle: `main` in team play, a player id otherwise. */
  tip: (id: string) => `wl-tip:${id}`,
  hub: 'wl-hub',
  /** The opposing team's left / right marker. */
  guess: 'wl-guess',
  pawn: (team: WavelengthTeam) => `wl-pawn:${team}`,
};

/** One step of the reveal, slow enough for the whole table to follow. */
export const WL_STEP_MS = 1300;
export const WL_CHIP_FLY_MS = 1200;

export type WlRoleIcon = 'psychic' | 'dial' | 'lock' | 'side' | 'wait';

export type WlSeatInfo = {
  id: string;
  name: string;
  team: WavelengthTeam | null;
  isMe: boolean;
  isPsychic: boolean;
  /** This seat is expected to do something right now. */
  acting: boolean;
  /** What the seat is doing this round, in a few words. */
  role: string;
  roleIcon: WlRoleIcon;
  /** Own score in "everyone guesses" play; the team's score otherwise. */
  score: number;
  /** Points from the round on show, once they have landed. */
  roundPoints: number | null;
  /** Colour of this seat's own needle; null in team play. */
  needleColor: string | null;
};

type SeatScores = {
  teams: Record<WavelengthTeam, number>;
  players: Record<string, number>;
  /** Round points that have reached their seat, by player id. */
  landed: Record<string, number>;
};

export function buildWlSeats(view: WavelengthPlayerView, scores: SeatScores): WlSeatInfo[] {
  const over = view.phase === 'game_over';
  return view.players.map((player, index) => {
    const isPsychic = player.id === view.psychicId;
    const pairs = view.mode === 'pairs';
    const locked = view.lockedGuesserIds.includes(player.id);
    let role = '';
    let roleIcon: WlRoleIcon = 'wait';
    let acting = false;

    if (over) {
      role = pairs ? 'จบเกม' : player.team ? WL_TEAM_LABEL[player.team] : '';
    } else if (isPsychic) {
      roleIcon = 'psychic';
      acting = view.phase === 'psychic_setup' || view.phase === 'clue';
      role =
        view.phase === 'psychic_setup'
          ? 'คนใบ้ · เลือกสเปกตรัม'
          : view.phase === 'clue'
            ? 'คนใบ้ · คิดคำใบ้'
            : 'คนใบ้ · ห้ามพูด';
    } else if (pairs) {
      if (view.phase === 'team_dial') {
        acting = !locked;
        roleIcon = locked ? 'lock' : 'dial';
        role = locked ? 'ล็อกเข็มแล้ว' : 'กำลังหมุนเข็ม';
      } else if (view.phase === 'reveal') {
        roleIcon = 'lock';
        role = 'คนทาย';
      } else {
        role = 'คนทาย · รอคำใบ้';
      }
    } else if (player.team === view.activeTeam) {
      if (view.phase === 'team_dial') {
        acting = true;
        roleIcon = 'dial';
        role = 'หมุนเข็ม';
      } else if (view.phase === 'left_right' || view.phase === 'reveal') {
        roleIcon = 'lock';
        role = 'ล็อกเข็มแล้ว';
      } else {
        role = 'รอคำใบ้จากทีม';
      }
    } else if (view.phase === 'left_right') {
      acting = true;
      roleIcon = 'side';
      role = 'ทายซ้าย / ขวา';
    } else if (view.phase === 'reveal') {
      roleIcon = 'side';
      role = 'ทายซ้าย / ขวาแล้ว';
    } else {
      role = 'ฝั่งตรงข้าม · รอทาย';
    }

    return {
      id: player.id,
      name: player.name,
      team: player.team,
      isMe: player.id === view.myId,
      isPsychic: isPsychic && !over,
      acting,
      role,
      roleIcon,
      score: pairs ? (scores.players[player.id] ?? 0) : scores.teams[player.team ?? 'orange'],
      roundPoints: scores.landed[player.id] ?? null,
      needleColor: pairs ? wlSeatNeedleColor(index) : null,
    };
  });
}
