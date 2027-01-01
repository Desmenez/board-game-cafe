import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import {
  wttdCanWeaknessPassMonster,
  wttdEquipmentIsWorn,
  type WttdAction,
  type WttdEquipmentId,
  type WttdMonsterPower,
  type WttdPlayerView,
} from 'shared';
import { wttdEqLabel } from './wttdView';

/** ความยาวอนิเมชันต่อสู้ */
export const WTTD_FX_DAMAGE_MS = 1300;
export const WTTD_FX_WEAK_MS = 1000;
/** How long the card an explorer played stays on show beside the hero. */
const PLAYED_CARD_MS = 2900;

export type WttdFightFx = 'idle' | 'take_damage' | 'weakness_win' | 'special_win';

export type WttdEqState = {
  selectable: boolean;
  selected: boolean;
  /** A special card that can be played now (gold edge). */
  special: boolean;
  /** Cannot answer the monster on the table. */
  off: boolean;
  title: string;
};

/**
 * The dungeon fight as the viewer sees it: what the explorer may do with each piece of
 * equipment, the card they picked, and the combat animation every client plays when the
 * server bumps `combatAnimSeq`.
 */
export function useWttdCombat(
  view: WttdPlayerView,
  isExplorer: boolean,
  sendAction: (action: WttdAction) => void,
) {
  const reduceMotion = useReducedMotion();
  const run = view.phase === 'dungeon' ? view.dungeonRun : null;
  const equipment = view.hero.equipment;
  const currentPower = run?.currentCard ?? null;
  const awaitingRevive = Boolean(run?.awaitingHealingPotionRevival);

  const canReveal =
    isExplorer &&
    run != null &&
    !awaitingRevive &&
    currentPower == null &&
    run.resolvedCount < run.totalCards;
  const inResolve = isExplorer && run != null && !awaitingRevive && currentPower != null;

  const appliedSeqRef = useRef(0);
  const timerRef = useRef<number | null>(null);
  const [selectedEq, setSelectedEq] = useState<WttdEquipmentId | null>(null);
  const [fightFx, setFightFx] = useState<WttdFightFx>('idle');
  const [fxPower, setFxPower] = useState<WttdMonsterPower | null>(null);
  const [played, setPlayed] = useState<{ id: WttdEquipmentId; seq: number } | null>(null);
  const fightBusy = fightFx !== 'idle';

  const flags = run?.equipFlags;
  const precog = run?.vorpalPrecogMonsterPower ?? null;
  const canSpecial = useCallback(
    (eq: WttdEquipmentId): boolean => {
      if (!inResolve || fightBusy || currentPower == null || !flags) return false;
      if (!equipment.includes(eq)) return false;
      if (eq === 'warrior_vorpal_sword' || eq === 'rogue_vorpal_dagger') {
        return precog != null && currentPower === precog && !flags.vorpalBladeUsed;
      }
      if (eq === 'barbarian_vorpal_axe') return !flags.vorpalAxeUsed;
      if (eq === 'mage_demonic_pact') return currentPower === 7 && !flags.demonicPactUsed;
      if (eq === 'mage_polymorph') return !flags.polymorphUsed;
      if (eq === 'rogue_ring_of_power') return currentPower <= 2;
      return false;
    },
    [inResolve, fightBusy, currentPower, flags, equipment, precog],
  );

  const matching = useMemo(
    () =>
      inResolve && currentPower != null
        ? equipment.filter((eq) => wttdCanWeaknessPassMonster(currentPower, eq))
        : [],
    [inResolve, currentPower, equipment],
  );
  const matchingPlayable = useMemo(
    () => matching.filter((eq) => !wttdEquipmentIsWorn(eq)),
    [matching],
  );
  const hasSpecial = equipment.some((eq) => canSpecial(eq));

  const clearTimer = useCallback(() => {
    if (timerRef.current != null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);
  useEffect(() => clearTimer, [clearTimer]);

  const seq = run?.combatAnimSeq ?? 0;
  const animKind = run?.combatAnimKind ?? 'none';
  const animPower = run?.combatMonsterPower ?? null;
  const animEq = run?.combatPlayedEquipmentId ?? null;
  useEffect(() => {
    if (seq === 0) {
      appliedSeqRef.current = 0;
      return;
    }
    if (seq <= appliedSeqRef.current) return;
    appliedSeqRef.current = seq;
    clearTimer();
    if (animKind === 'none' || reduceMotion === true) return;
    if (animPower != null) setFxPower(animPower);
    setFightFx(
      animKind === 'take_damage'
        ? 'take_damage'
        : animKind === 'weakness'
          ? 'weakness_win'
          : 'special_win',
    );
    timerRef.current = window.setTimeout(
      () => {
        timerRef.current = null;
        setFightFx('idle');
        setFxPower(null);
      },
      animKind === 'take_damage' ? WTTD_FX_DAMAGE_MS : WTTD_FX_WEAK_MS,
    );
    if (animEq != null) setPlayed({ id: animEq, seq });
  }, [seq, animKind, animPower, animEq, clearTimer, reduceMotion]);

  useEffect(() => {
    if (!played) return;
    const timer = window.setTimeout(() => setPlayed(null), PLAYED_CARD_MS);
    return () => window.clearTimeout(timer);
  }, [played]);

  useEffect(() => {
    if (!run) {
      clearTimer();
      setFightFx('idle');
      setFxPower(null);
      setPlayed(null);
    }
  }, [run, clearTimer]);

  useEffect(() => {
    setSelectedEq(null);
  }, [inResolve, currentPower]);

  const selectedPlayable =
    selectedEq != null &&
    !fightBusy &&
    (canSpecial(selectedEq) || matchingPlayable.includes(selectedEq));

  const eqState = (eq: WttdEquipmentId): WttdEqState => {
    const worn = wttdEquipmentIsWorn(eq);
    const canMatch =
      inResolve && currentPower != null && wttdCanWeaknessPassMonster(currentPower, eq);
    const weakness = inResolve && !fightBusy && canMatch && !worn;
    const special = canSpecial(eq);
    const selectable = weakness || special;
    const label = wttdEqLabel(eq);
    const title = !isExplorer
      ? label
      : !inResolve
        ? `${label} — รอเปิดการ์ดถัดไป`
        : fightBusy
          ? `${label} — กำลังตัดสิน…`
          : worn
            ? `${label} — สวมใส่ (เล่นการ์ดไม่ได้)`
            : weakness && special
              ? `${label} — แพ้ทางหรือพิเศษ — กดเล่นการ์ดใช้พลังพิเศษ (กำจัดมอน 7)`
              : weakness
                ? `${label} — แพ้ทาง (เลือกแล้วกดเล่นการ์ด)`
                : special
                  ? `${label} — การ์ดพิเศษ (เลือกแล้วกดเล่นการ์ด)`
                  : !canMatch
                    ? `${label} — ไม่ตรงสัญลักษณ์แพ้ทาง`
                    : label;
    return {
      selectable,
      selected: selectedEq === eq,
      special,
      off: inResolve && !selectable,
      title,
    };
  };

  const play = () => {
    if (!selectedPlayable || selectedEq == null) return;
    if (canSpecial(selectedEq)) {
      if (selectedEq === 'warrior_vorpal_sword' || selectedEq === 'rogue_vorpal_dagger') {
        sendAction({ type: 'dungeon_use_vorpal_blade' });
      } else if (selectedEq === 'barbarian_vorpal_axe') {
        sendAction({ type: 'dungeon_use_vorpal_axe' });
      } else if (selectedEq === 'mage_demonic_pact') {
        sendAction({ type: 'dungeon_use_demonic_pact' });
      } else if (selectedEq === 'mage_polymorph') {
        sendAction({ type: 'dungeon_use_polymorph' });
      } else if (selectedEq === 'rogue_ring_of_power') {
        sendAction({ type: 'dungeon_use_ring_of_power' });
      }
      setSelectedEq(null);
      return;
    }
    sendAction({ type: 'dungeon_weakness_pass', equipmentId: selectedEq });
  };

  /** Why no card can be played, when that is the case. */
  const noPlayNote = !inResolve
    ? null
    : matchingPlayable.length > 0
      ? null
      : hasSpecial
        ? 'ไม่มีแพ้ทาง — เลือกการ์ดพิเศษ (ขอบทอง) แล้วกดเล่นการ์ด หรือรับดาเมจ'
        : matching.length > 0
          ? 'มีใบที่ตรงแพ้ทางแต่เป็นของสวมใส่ — ต้องรับดาเมจ'
          : 'ไม่มีอุปกรณ์ที่ตรงแพ้ทางหรือการ์ดพิเศษที่เล่นได้ — ต้องรับดาเมจ';

  return {
    run,
    canReveal,
    inResolve,
    awaitingRevive,
    currentPower,
    fightFx,
    fightBusy,
    /** The monster to draw: the one on the table, or the one an animation is finishing. */
    shownPower: currentPower ?? fxPower,
    played,
    eqState,
    toggleEq: (eq: WttdEquipmentId) => setSelectedEq((current) => (current === eq ? null : eq)),
    selectedPlayable,
    noPlayNote,
    play,
    reveal: () => sendAction({ type: 'dungeon_reveal' }),
    takeDamage: () => {
      if (!fightBusy) sendAction({ type: 'dungeon_take_damage' });
    },
  };
}

export type WttdCombat = ReturnType<typeof useWttdCombat>;
