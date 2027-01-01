import { useEffect, useState } from 'react';
import {
  WTTD_EQUIPMENT_BY_CLASS,
  wttdExplorerBaseHp,
  wttdExplorerHpBonusContributors,
  wttdExplorerMaxHpFromEquipment,
  wttdMonsterPowersPassableWithEquipment,
  type WttdMonsterPower,
  type WttdPlayerView,
} from 'shared';
import { GameCard } from '../../../components/game-kit';
import { WTTD_HERO_TITLE, wttdArt, wttdEqLabel, wttdMonsterUrl } from '../wttdView';

type Props = {
  view: WttdPlayerView;
  /** The monster the viewer has drawn and must place or discard. */
  pendingPower: WttdMonsterPower | null;
  onZoomMonster: (power: WttdMonsterPower) => void;
};

const DECK_LAYERS = [0, 1, 2, 3];

/** The face-down dungeon pile. A card that joins after the first paint slides in. */
function DungeonPile({ count }: { count: number }) {
  const [live, setLive] = useState(false);
  useEffect(() => setLive(true), []);

  return (
    <section className="wd-pile" aria-label="กองดันเจี้ยน">
      <h3 className="wd-zone__title">
        กองดันเจี้ยน <span className="wd-zone__count">{count} ใบ</span>
      </h3>
      {count === 0 ? (
        <p className="wd-pile__empty">
          ยังไม่มีการ์ดในดันเจี้ยน — ใส่จากสำรับมอนด้านล่างเมื่อถึงคิว
        </p>
      ) : (
        <div className="wd-pile__row" data-live={live} aria-hidden>
          {Array.from({ length: count }, (_, i) => (
            <GameCard
              key={i}
              className="wd-card wd-pile__card"
              backSrc={wttdArt.cardBack}
              label=""
              faceDown
            />
          ))}
        </div>
      )}
    </section>
  );
}

/** The bidding table: the dungeon pile, the shared hero before the dungeon, and the deck. */
export function WttdAuction({ view, pendingPower, onZoomMonster }: Props) {
  const hero = view.myHero;
  const equipment = view.hero.equipment;
  const hpMax = wttdExplorerMaxHpFromEquipment(hero, equipment);
  const bonuses = wttdExplorerHpBonusContributors(equipment);
  const passable = wttdMonsterPowersPassableWithEquipment(equipment);

  return (
    <div className="wd-auction">
      <DungeonPile count={view.dungeonFaceDownCount} />

      <section className="wd-hero" aria-label="สถานะก่อนเข้าดันเจี้ยน">
        <GameCard
          className="wd-card wd-hero__card"
          src={wttdArt.heroes[hero]}
          label={WTTD_HERO_TITLE[hero]}
        />
        <div className="wd-hero__body">
          <h3 className="wd-zone__title">
            {WTTD_HERO_TITLE[hero]} <span className="wd-zone__count">ก่อนเข้าดันเจี้ยน</span>
          </h3>
          <dl className="wd-hero__stats">
            <dt>HP เต็มตอนเข้าดันเจี้ยน</dt>
            <dd className="wd-hero__hp">{hpMax}</dd>
            <dt>HP เริ่มต้น</dt>
            <dd>{wttdExplorerBaseHp(hero)}</dd>
            <dt>โบนัสจากอุปกรณ์</dt>
            <dd>
              {bonuses.length === 0
                ? 'ไม่มี (+0)'
                : bonuses.map(({ id, bonus }) => `${wttdEqLabel(id)} +${bonus}`).join(' · ')}
            </dd>
            <dt>อุปกรณ์ในชุด</dt>
            <dd>
              {equipment.length} / {WTTD_EQUIPMENT_BY_CLASS[hero].length} ใบ
            </dd>
          </dl>
          {view.awaitingDungeonEntry && view.vorpalPrecogMonsterPower != null ? (
            <p className="wd-hero__note">
              เป้าวอร์ปัล: พลัง <strong>{view.vorpalPrecogMonsterPower}</strong>
            </p>
          ) : null}
          <div className="wd-passable" aria-label="มอนที่แพ้ทางได้จากชุดอุปกรณ์">
            <p className="wd-passable__label">สามารถปราบ (แพ้ทางจากอุปกรณ์ที่มี)</p>
            {passable.length > 0 ? (
              <ul className="wd-passable__list">
                {passable.map((power) => (
                  <li key={power}>
                    <button
                      type="button"
                      className="wd-passable__hit"
                      aria-label={`ดูการ์ดมอนพลัง ${power} ขนาดใหญ่`}
                      onClick={() => onZoomMonster(power)}
                    >
                      <img src={wttdMonsterUrl(power)} alt="" />
                      <span className="wd-passable__pow">{power}</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="wd-passable__empty">
                ยังไม่มีมอนที่แพ้ทางได้จากชุดนี้ —
                ในเฟสดันเจี้ยนต้องรับดาเมจหรือรออุปกรณ์ที่ตรงสัญลักษณ์
              </p>
            )}
          </div>
        </div>
      </section>

      {pendingPower != null ? (
        <section className="wd-draw" aria-label="มอนที่จั่วได้">
          <h3 className="wd-zone__title">
            มอนที่จั่วได้ <span className="wd-zone__count">พลัง {pendingPower}</span>
          </h3>
          <GameCard
            key={pendingPower}
            className="wd-card wd-draw__card wd-draw__card--drawn"
            src={wttdMonsterUrl(pendingPower)}
            label="ดูการ์ดมอนใหญ่และคำอธิบาย"
            onClick={() => onZoomMonster(pendingPower)}
          />
        </section>
      ) : (
        <section className="wd-draw" aria-labelledby="wd-deck-title">
          <h3 id="wd-deck-title" className="wd-zone__title">
            สำรับมอนกลางโต๊ะ
          </h3>
          <div className="wd-deck" aria-hidden>
            {DECK_LAYERS.map((i) => (
              <img
                key={i}
                src={wttdArt.cardBack}
                alt=""
                className="wd-deck__layer"
                style={{ translate: `${i * 3}px ${-i * 3}px` }}
                draggable={false}
              />
            ))}
          </div>
          <p className="wd-draw__count">
            สำรับเหลือ <strong>{view.monsterDeckRemaining}</strong> ใบ
          </p>
        </section>
      )}
    </div>
  );
}
