import { useEffect, useRef, useState } from 'react';
import type {
  SurviveTheIslandEliminationCause,
  SurviveTheIslandPlacement,
  SurviveTheIslandReveal,
} from 'shared';
import { fireStiRescueConfetti } from '../../utils/winCelebration';
import {
  STI_ABILITY_LABEL,
  STI_CREATURE_LABEL,
  stiAbilitySrc,
  stiAdventurerSrc,
  stiArt,
  stiCreatureSrc,
} from './art';
import { stiGhosts, type StiGhost, type StiView } from './stiBoard';
import { stiTileLocationLabel, stiTileRevealCard, stiTileRevealTitle } from './tileRevealCopy';

/** Something that happened on the table, said the same way in the notice and the log. */
export type StiEvent = {
  id: string;
  tone: 'info' | 'error' | 'success';
  src: string;
  /** The picture is a hex tile, not a standing piece. */
  hex: boolean;
  title: string;
  detail: string;
};

const NOTICE_MS = 2800;
const LOG_LIMIT = 30;

const CAUSE_LABEL: Record<SurviveTheIslandEliminationCause, string> = {
  shark: 'ถูกฉลามกิน',
  'sea-serpent': 'ถูกงูทะเลกลืน',
  volcano: 'ภูเขาไฟปะทุ',
  whirlpool: 'ถูกวังวนกลืน',
  kaiju: 'ถูกไคจูผลักตาย',
};

function causeSrc(cause: SurviveTheIslandEliminationCause) {
  if (cause === 'volcano') return { src: stiArt.effects.volcano, hex: true };
  if (cause === 'whirlpool') return { src: stiArt.effects.whirlpool, hex: true };
  return { src: stiCreatureSrc(cause), hex: false };
}

function reducedMotion() {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** What is new in `next` compared with `prev`, oldest first. */
function newEvents(prev: StiView, next: StiView, myId: string): StiEvent[] {
  const who = (playerId: string) => {
    const name = next.players.find((player) => player.id === playerId)?.name ?? playerId;
    return playerId === myId ? 'คุณ' : name;
  };
  const events: StiEvent[] = [];

  const reveal = next.lastReveal;
  if (reveal && reveal.id !== prev.lastReveal?.id) {
    const card = stiTileRevealCard(reveal.back);
    const terrain = next.tiles.find((tile) => tile.id === reveal.tileId)?.terrain ?? null;
    events.push({
      id: `reveal-${reveal.id}`,
      tone: 'info',
      src: card.src,
      hex: true,
      title: stiTileRevealTitle(reveal.back),
      detail: `${who(reveal.playerId)}จม${stiTileLocationLabel(reveal.tileId, terrain)}`,
    });
  }

  if (next.abilityUseNoticeSeq !== prev.abilityUseNoticeSeq && next.abilityUseNotice) {
    const notice = next.abilityUseNotice;
    events.push({
      id: `ability-${next.abilityUseNoticeSeq}`,
      tone: 'info',
      src: stiAbilitySrc(notice.ability),
      hex: true,
      title: `${who(notice.playerId)}ใช้${STI_ABILITY_LABEL[notice.ability]}`,
      detail: 'ใช้ความสามารถ 1 ใบ',
    });
  }

  if (next.creatureDieNoticeSeq !== prev.creatureDieNoticeSeq && next.creatureDieNotice) {
    const notice = next.creatureDieNotice;
    events.push({
      id: `die-${next.creatureDieNoticeSeq}`,
      tone: 'info',
      src: stiCreatureSrc(notice.kind),
      hex: false,
      title: `ลูกเต๋าออก${STI_CREATURE_LABEL[notice.kind]}`,
      detail: `${who(notice.playerId)}ทอยลูกเต๋าสัตว์ทะเล`,
    });
  }

  if (next.rescueNoticeSeq !== prev.rescueNoticeSeq && next.rescueNotice) {
    const notice = next.rescueNotice;
    events.push({
      id: `rescue-${next.rescueNoticeSeq}`,
      tone: 'success',
      src: stiAdventurerSrc(notice.color),
      hex: false,
      title: `${who(notice.playerId)}ขึ้นฝั่งสำเร็จ`,
      detail: `ได้สมบัติ +${notice.treasure} แต้ม`,
    });
  }

  if (
    next.eliminationNoticeSeq !== prev.eliminationNoticeSeq &&
    next.eliminationNotice?.victims.length
  ) {
    const notice = next.eliminationNotice;
    const counts = new Map<string, number>();
    for (const victim of notice.victims) {
      counts.set(victim.playerId, (counts.get(victim.playerId) ?? 0) + 1);
    }
    events.push({
      id: `lost-${next.eliminationNoticeSeq}`,
      tone: counts.has(myId) ? 'error' : 'info',
      ...causeSrc(notice.cause),
      title: CAUSE_LABEL[notice.cause],
      detail: [...counts]
        .map(([playerId, count]) => `${who(playerId)}เสีย ${count} ตัว`)
        .join(' · '),
    });
  }

  return events;
}

/**
 * Turns state updates into things to show: one notice at a time, a log, pieces
 * leaving the board, the tile that is sinking and the "just placed" marker.
 */
export function useStiEvents(view: StiView, myId: string) {
  const [last, setLast] = useState(view);
  const [queue, setQueue] = useState<StiEvent[]>([]);
  const [log, setLog] = useState<StiEvent[]>([]);
  const [ghosts, setGhosts] = useState<StiGhost[]>([]);
  const [sinking, setSinking] = useState<SurviveTheIslandReveal | null>(null);
  const [placement, setPlacement] = useState<SurviveTheIslandPlacement | null>(null);

  if (view !== last) {
    setLast(view);
    const restarted = view.phase === 'setup_adventurers' && last.phase !== 'setup_adventurers';
    if (restarted) {
      setQueue([]);
      setLog([]);
      setGhosts([]);
      setSinking(null);
      setPlacement(null);
    } else {
      const events = newEvents(last, view, myId);
      if (events.length) {
        // Never let a burst of events hold the notice for long.
        setQueue((current) => [...current, ...events].slice(-3));
        setLog((current) => [...events].reverse().concat(current).slice(0, LOG_LIMIT));
      }
      if (!reducedMotion()) {
        const gone = stiGhosts(last, view);
        if (gone.length) setGhosts((current) => [...current, ...gone]);
        if (view.lastReveal && view.lastReveal.id !== last.lastReveal?.id) {
          setSinking(view.lastReveal);
        }
      }
      if (view.lastPlacement && view.lastPlacement.id !== last.lastPlacement?.id) {
        setPlacement(view.lastPlacement);
      }
    }
  }

  const notice = queue[0] ?? null;
  const noticeId = notice?.id ?? null;
  useEffect(() => {
    if (noticeId == null) return;
    const timer = window.setTimeout(() => {
      setQueue((current) => (current[0]?.id === noticeId ? current.slice(1) : current));
    }, NOTICE_MS);
    return () => window.clearTimeout(timer);
  }, [noticeId]);

  const rescueSeq = useRef(view.rescueNoticeSeq);
  useEffect(() => {
    if (view.rescueNoticeSeq === rescueSeq.current) return;
    rescueSeq.current = view.rescueNoticeSeq;
    if (view.rescueNotice) fireStiRescueConfetti();
  }, [view.rescueNoticeSeq, view.rescueNotice]);

  return {
    notice,
    dismissNotice: () => setQueue((current) => current.slice(1)),
    log,
    ghosts,
    endGhost: (key: string) => setGhosts((current) => current.filter((item) => item.key !== key)),
    sinking,
    endSinking: () => setSinking(null),
    placement,
    endPlacement: () => setPlacement(null),
  };
}
