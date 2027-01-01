import { useEffect, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import {
  WTTD_EQUIPMENT_BY_CLASS,
  WTTD_HERO_CLASSES,
  type WttdHeroClass,
  type WttdPlayerView,
} from 'shared';
import { GameCard } from '../../../components/game-kit';
import { PlayerAvatar } from '../../../components/player-avatar';
import { WTTD_HERO_TITLE, wttdArt, wttdEqLabel } from '../wttdView';

type Picker = { id: string; name: string; ready: boolean };

/** The four hero classes as cards; a card turns face up once someone wants it. */
function HeroGrid({
  selected,
  revealed,
  pickers,
  myId,
  onPick,
}: {
  selected: WttdHeroClass | null;
  revealed: (hero: WttdHeroClass) => boolean;
  pickers?: (hero: WttdHeroClass) => Picker[];
  myId: string;
  onPick: (hero: WttdHeroClass) => void;
}) {
  return (
    <div className="wd-pick-grid">
      {WTTD_HERO_CLASSES.map((hero) => (
        <div key={hero} className="wd-pick">
          <GameCard
            className="wd-card wd-pick__card"
            src={wttdArt.heroes[hero]}
            backSrc={wttdArt.cardBack}
            label={WTTD_HERO_TITLE[hero]}
            hiddenLabel={WTTD_HERO_TITLE[hero]}
            faceDown={!revealed(hero)}
            selected={selected === hero}
            onClick={() => onPick(hero)}
          />
          <span className="wd-pick__label">{WTTD_HERO_TITLE[hero]}</span>
          {pickers ? (
            <div className="wd-pick__tags" aria-live="polite">
              {pickers(hero).map((picker) => (
                <span
                  key={picker.id}
                  className="wd-pick-tag"
                  data-ready={picker.ready}
                  data-me={picker.id === myId}
                  title={picker.name}
                >
                  <PlayerAvatar playerId={picker.id} name={picker.name} size={20} decorative />
                  <span className="wd-pick-tag__name">{picker.name}</span>
                  {picker.ready ? <span className="wd-pick-tag__chip">พร้อม</span> : null}
                </span>
              ))}
            </div>
          ) : null}
        </div>
      ))}
    </div>
  );
}

/** Hero pick: everyone votes for the class the table will share. */
export function WttdHeroPickStage({
  view,
  myId,
  onPick,
}: {
  view: WttdPlayerView;
  myId: string;
  onPick: (hero: WttdHeroClass) => void;
}) {
  const pick = view.heroPick;
  if (!pick) return null;

  if (pick.mode === 'random') {
    return (
      <div className="wd-stage">
        <h2 className="wd-stage__title">สุ่มฮีโร่กลางโต๊ะ</h2>
        <p className="wd-stage__lead">ระบบสุ่มคลาสเดียวให้ทุกคน — รอสักครู่…</p>
        <div className="wd-pick-grid" aria-hidden>
          {WTTD_HERO_CLASSES.map((hero) => (
            <GameCard
              key={hero}
              className="wd-card wd-pick__card wd-pick__card--shuffle"
              backSrc={wttdArt.cardBack}
              label=""
              faceDown
            />
          ))}
        </div>
      </div>
    );
  }

  const pickersOf = (hero: WttdHeroClass): Picker[] =>
    view.players
      .filter((player) => pick.preferences[player.id] === hero)
      .map((player) => ({
        id: player.id,
        name: player.name,
        ready: pick.ready[player.id] === true,
      }));

  return (
    <div className="wd-stage">
      <h2 className="wd-stage__title">เลือกฮีโร่</h2>
      <p className="wd-stage__lead">
        เลือกคลาสที่อยากให้โต๊ะใช้ — ถ้าทุกคนเลือกตรงกันจะได้คลาสนั้น
        ถ้าไม่ตรงกันจะสุ่มจากคลาสที่มีคนเลือก แล้วทุกคนจะได้ฮีโร่คลาสเดียวกัน
      </p>
      <HeroGrid
        selected={pick.preferences[myId] ?? null}
        revealed={(hero) => pickersOf(hero).length > 0}
        pickers={pickersOf}
        myId={myId}
        onPick={onPick}
      />
    </div>
  );
}

/** After a dungeon: the explorer keeps or swaps the table's hero; the rest wait. */
export function WttdPostDungeonStage({
  view,
  myId,
  selected,
  onSelect,
}: {
  view: WttdPlayerView;
  myId: string;
  selected: WttdHeroClass;
  onSelect: (hero: WttdHeroClass) => void;
}) {
  const choice = view.postDungeonHeroChoice;
  if (!choice) return null;

  if (myId !== choice.explorerId) {
    const explorerName =
      view.players.find((player) => player.id === choice.explorerId)?.name ?? 'ผู้เล่น';
    return (
      <div className="wd-stage">
        <h2 className="wd-stage__title">ฮีโร่กลางโต๊ะหลังดันเจี้ยน</h2>
        <p className="wd-stage__lead">
          รอ {explorerName} (ผู้เข้าดันเจี้ยนล่าสุด) ยืนยันหรือเปลี่ยนฮีโร่กลางโต๊ะ —
          เมื่อยืนยันแล้วเขาจะเป็นคนเปิดประมูลคนแรก
        </p>
        <GameCard
          className="wd-card wd-stage__hero"
          src={wttdArt.heroes[choice.sharedHero]}
          label={WTTD_HERO_TITLE[choice.sharedHero]}
        />
        <p className="wd-stage__note">ฮีโร่ปัจจุบัน: {WTTD_HERO_TITLE[choice.sharedHero]}</p>
      </div>
    );
  }

  return (
    <div className="wd-stage">
      <h2 className="wd-stage__title">เลือกฮีโร่กลางโต๊ะหลังดันเจี้ยน</h2>
      <p className="wd-stage__lead">
        กดการ์ดเพื่อเลือกคลาส จากนั้นกดปุ่มด้านล่างเพื่อยืนยัน — คุณจะเป็นคนเปิดประมูลคนแรก
      </p>
      <HeroGrid selected={selected} revealed={() => true} myId={myId} onPick={onSelect} />
    </div>
  );
}

/** Role reveal: the hero card turns over, then its six equipment cards one by one. */
export function WttdRoleRevealStage({ hero }: { hero: WttdHeroClass }) {
  const reduceMotion = useReducedMotion();
  const equipment = WTTD_EQUIPMENT_BY_CLASS[hero];
  const total = equipment.length + 1;
  const [shown, setShown] = useState(reduceMotion ? total : 0);

  useEffect(() => {
    if (shown >= total) return;
    const timer = window.setTimeout(() => setShown((n) => n + 1), shown === 0 ? 250 : 130);
    return () => window.clearTimeout(timer);
  }, [shown, total]);

  return (
    <div className="wd-stage">
      <h2 className="wd-stage__title">เปิดเผยฮีโร่ของคุณ</h2>
      <GameCard
        className="wd-card wd-stage__hero"
        src={wttdArt.heroes[hero]}
        backSrc={wttdArt.cardBack}
        label={WTTD_HERO_TITLE[hero]}
        faceDown={shown < 1}
      />
      <p className="wd-stage__note wd-stage__note--strong">{WTTD_HERO_TITLE[hero]}</p>
      <p className="wd-stage__lead">อุปกรณ์ของคลาสนี้</p>
      <div className="wd-reveal-grid">
        {equipment.map((id, index) => (
          <GameCard
            key={id}
            className="wd-card wd-reveal-grid__card"
            src={wttdArt.equipment[id]}
            backSrc={wttdArt.cardBack}
            label={wttdEqLabel(id)}
            faceDown={shown < index + 2}
          />
        ))}
      </div>
    </div>
  );
}
