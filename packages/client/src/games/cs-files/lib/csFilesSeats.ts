import type { CsFilesPlayerView, CsFilesRole } from 'shared';
import { CS_FILES_ROLE_LABEL_TH } from 'shared';

/** What the viewer has been told about a player; never more than their view carries. */
export type CsFilesKnownTag = 'murderer' | 'accomplice' | 'evil' | 'witness' | null;

export type CsFilesSeatInfo = {
  id: string;
  name: string;
  isMe: boolean;
  isForensic: boolean;
  /** Everyone is waiting for this player. */
  active: boolean;
  status: string;
  /** Still has the one accusation; always false for the forensic scientist. */
  hasBadge: boolean;
  known: CsFilesKnownTag;
};

export const CS_FILES_KNOWN_LABEL: Record<Exclude<CsFilesKnownTag, null>, string> = {
  murderer: 'ฆาตกร',
  accomplice: 'สมรู้ร่วมคิด',
  evil: 'ฝ่ายร้าย',
  witness: 'พยาน',
};

function tagFromRole(role: CsFilesRole | undefined): CsFilesKnownTag {
  if (role === 'murderer') return 'murderer';
  if (role === 'accomplice') return 'accomplice';
  if (role === 'witness') return 'witness';
  return null;
}

/** The tag the viewer may see on a player: from the final reveal, else from their own role's knowledge. */
export function csFilesKnownTag(gs: CsFilesPlayerView, playerId: string): CsFilesKnownTag {
  if (gs.gameOverReveal) return tagFromRole(gs.gameOverReveal.roles[playerId]);
  if (gs.murdererId != null && gs.murdererId === playerId) return 'murderer';
  if (gs.accompliceId != null && gs.accompliceId === playerId) return 'accomplice';
  if (gs.evilPairIds?.includes(playerId)) return 'evil';
  return null;
}

/** One line per player: what they are doing this step, and whether they can still accuse. */
export function buildCsFilesSeats(gs: CsFilesPlayerView, myId: string): CsFilesSeatInfo[] {
  const sub = gs.phase === 'investigation' ? gs.investigationSubPhase : undefined;
  const over = gs.phase === 'game_over';

  return gs.players.map((player) => {
    const seat = gs.seats.find((entry) => entry.id === player.id);
    const isForensic = gs.forensicId === player.id;
    const base = {
      id: player.id,
      name: player.name,
      isMe: player.id === myId,
      isForensic,
      hasBadge: !isForensic && Boolean(seat?.hasBadge),
      known: csFilesKnownTag(gs, player.id),
    };

    if (over) {
      const role = gs.gameOverReveal?.roles[player.id];
      // The role is spelled out in the status line; no tag beside it.
      return {
        ...base,
        known: null,
        active: false,
        status: role ? CS_FILES_ROLE_LABEL_TH[role] : 'จบเกม',
      };
    }

    if (gs.phase === 'composition' || gs.phase === 'role_reveal') {
      // Nobody has been shown their role yet.
      return { ...base, known: null, active: false, status: 'กำลังดูบทบาท' };
    }

    if (isForensic) {
      if (sub === 'placing_pins') return { ...base, active: true, status: 'กำลังวางหมุด' };
      if (sub === 'replacing_situation') {
        return { ...base, active: true, status: 'กำลังเปลี่ยนแผ่นสถานการณ์' };
      }
      return { ...base, active: false, status: 'นักนิติวิทยาศาสตร์' };
    }

    if (gs.phase === 'witness_hunt' && gs.murdererId === player.id) {
      return { ...base, active: true, status: 'กำลังชี้ตัวพยาน' };
    }

    if (sub === 'presenting' && gs.currentSpeakerId === player.id) {
      return { ...base, active: true, status: 'กำลังตัดสินใจ' };
    }

    return {
      ...base,
      active: false,
      status: base.hasBadge ? 'มีสิทธิ์ไขคดี' : 'หมดสิทธิ์ไขคดี',
    };
  });
}
