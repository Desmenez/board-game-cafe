import { motion } from 'motion/react';
import {
  WTTD_WEAKNESS_SYMBOL_TH,
  wttdMonsterWeaknesses,
  type WttdPlayerView,
  type WttdWeaknessSymbol,
} from 'shared';
import { GameCard } from '../../../components/game-kit';
import {
  WTTD_FX_DAMAGE_MS as FX_DAMAGE_MS,
  WTTD_FX_WEAK_MS as FX_WEAK_MS,
  type WttdCombat,
  type WttdFightFx as FightFx,
} from '../useWttdCombat';
import { WTTD_HERO_TITLE, wttdArt, wttdEqLabel, wttdMonsterUrl } from '../wttdView';

const EASE = [0.22, 1, 0.36, 1] as const;

function heroAnim(fx: FightFx) {
  if (fx === 'take_damage') {
    return {
      rotateZ: [0, 0, -90, 0],
      y: 0,
      transition: { duration: FX_DAMAGE_MS / 1000, times: [0, 0.28, 0.55, 1], ease: EASE },
    };
  }
  if (fx === 'weakness_win' || fx === 'special_win') {
    return {
      y: [0, -11, 0, 0],
      rotateZ: 0,
      transition: {
        duration: FX_WEAK_MS / 1000,
        times: [0, 0.1, 0.22, 1],
        ease: 'easeInOut' as const,
      },
    };
  }
  return { rotateZ: 0, y: 0, transition: { duration: 0.2 } };
}

function monsterAnim(fx: FightFx) {
  if (fx === 'take_damage') {
    return {
      y: [0, -12, 0, 0],
      opacity: [1, 1, 1, 0],
      rotateZ: 0,
      transition: {
        duration: FX_DAMAGE_MS / 1000,
        times: [0, 0.14, 0.28, 1],
        ease: 'easeInOut' as const,
      },
    };
  }
  if (fx === 'weakness_win' || fx === 'special_win') {
    return {
      rotateZ: fx === 'weakness_win' ? [0, 0, 90, 0] : [0, 0, 90, -90],
      opacity: [1, 1, 1, 0],
      y: 0,
      transition: { duration: FX_WEAK_MS / 1000, times: [0, 0.22, 0.52, 1], ease: EASE },
    };
  }
  return { y: 0, opacity: 1, rotateZ: 0, transition: { duration: 0.2 } };
}

/** The dungeon run: the row of monsters, then hero against the monster on the table. */
export function WttdDungeonStage({ view, combat }: { view: WttdPlayerView; combat: WttdCombat }) {
  const run = combat.run;
  const explorerId = view.explorerId;
  if (!run || !explorerId) return null;

  const hero = view.playerHero[explorerId] ?? view.myHero;
  const { hp, hpMax } = view.hero;
  const hpPct = hpMax > 0 ? (100 * hp) / hpMax : 0;
  const shownPower = combat.shownPower;
  const weaknesses: readonly WttdWeaknessSymbol[] =
    shownPower != null ? wttdMonsterWeaknesses(shownPower) : [];
  const stack = view.dungeonStackPreview ?? [];

  return (
    <div className="wd-dungeon">
      {stack.length > 0 ? (
        <div className="wd-run" aria-label="ลำดับมอนในดันเจี้ยน">
          {stack.map((power, i) => {
            const isCurrent = i === run.resolvedCount;
            const faceUp = i < run.resolvedCount || (isCurrent && run.currentCard != null);
            const face = isCurrent && run.currentCard != null ? run.currentCard : power;
            return (
              <GameCard
                key={i}
                className="wd-card wd-run__card"
                src={wttdMonsterUrl(face)}
                backSrc={wttdArt.cardBack}
                label={`พลัง ${face}`}
                faceDown={!faceUp}
                selected={isCurrent && run.currentCard != null}
                disabled={i < run.resolvedCount}
              />
            );
          })}
        </div>
      ) : null}

      <div className="wd-arena">
        <div className="wd-arena__side">
          <motion.div className="wd-arena__card" initial={false} animate={heroAnim(combat.fightFx)}>
            <GameCard
              className="wd-card"
              src={wttdArt.heroes[hero]}
              label={WTTD_HERO_TITLE[hero]}
            />
          </motion.div>
          <div className="wd-arena__hp">
            <p className="wd-arena__hp-text">
              HP รอบนี้{' '}
              <strong>
                {hp}/{hpMax}
              </strong>
            </p>
            <div className="wd-hp-bar" aria-hidden>
              <div className="wd-hp-bar__fill" style={{ width: `${hpPct}%` }} />
            </div>
          </div>
          {combat.played ? (
            <img
              key={combat.played.seq}
              className="wd-arena__played"
              src={wttdArt.equipment[combat.played.id]}
              alt={wttdEqLabel(combat.played.id)}
            />
          ) : null}
        </div>

        <div className="wd-arena__vs" aria-hidden>
          VS
        </div>

        <div className="wd-arena__side">
          <motion.div
            className="wd-arena__card"
            initial={false}
            animate={monsterAnim(combat.fightFx)}
          >
            {shownPower != null ? (
              <GameCard
                key={shownPower}
                className="wd-card"
                src={wttdMonsterUrl(shownPower)}
                label={`พลัง ${shownPower}`}
              />
            ) : (
              <GameCard className="wd-card" backSrc={wttdArt.cardBack} label="" faceDown />
            )}
          </motion.div>
          <div className="wd-arena__weak">
            {weaknesses.length > 0 ? (
              <>
                <span className="wd-arena__weak-label">แพ้ทาง</span>
                {weaknesses.map((symbol) => (
                  <span key={symbol} className="wd-arena__weak-item">
                    <img src={wttdArt.weaknessIconBySymbol[symbol]} alt="" />
                    {WTTD_WEAKNESS_SYMBOL_TH[symbol]}
                  </span>
                ))}
              </>
            ) : null}
          </div>
        </div>
      </div>

      <p className="wd-dungeon__note">
        {run.demonicPactBanishNextReveal && run.currentCard == null
          ? 'สัญญาปีศาจ: การ์ดนี้จะถูกกำจัดทันทีเมื่อเปิด'
          : 'เอกภพ: หากรอดดันเจี้ยนและพลังมอนทุกใบในรอบไม่ซ้ำกัน = ชนะเกมทันที'}
      </p>
    </div>
  );
}
