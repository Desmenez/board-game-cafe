import { useState } from 'react';
import type { SurviveTheIslandAbility } from 'shared';
import { flyAnchor } from '../../../components/game-kit';
import { Button } from '../../../components/ui';
import { STI_ABILITY_LABEL, stiAbilitySrc, stiAdventurerSrc, stiArt } from '../art';
import { stiAnchor, type StiAdventurer, type StiView } from '../stiBoard';
import { STI_ABILITY_DESCRIPTION } from '../tileRevealCopy';

type Props = {
  view: StiView;
  /** My adventurers still waiting to be put on the island. */
  unplaced: StiAdventurer[];
  selectedSetupAdventurerId: string | null;
  onSelectSetupAdventurer: (adventurerId: string) => void;
  /** My rafts still waiting to be put on the water. */
  unplacedRafts: number;
  selectedAbility: SurviveTheIslandAbility | null;
  /** Abilities can be played right now. */
  canUseAbility: boolean;
  onSelectAbility: (ability: SurviveTheIslandAbility) => void;
  onDevAutoPlace?: () => void;
};

/** What the viewer holds: pieces still to place during setup, then ability tiles. */
export function StiHand({
  view,
  unplaced,
  selectedSetupAdventurerId,
  onSelectSetupAdventurer,
  unplacedRafts,
  selectedAbility,
  canUseAbility,
  onSelectAbility,
  onDevAutoPlace,
}: Props) {
  const [inspected, setInspected] = useState<SurviveTheIslandAbility | null>(null);

  if (view.phase === 'setup_adventurers' && unplaced.length) {
    const groups = [
      ...unplaced
        .reduce((map, adventurer) => {
          const treasure = view.myAdventurerTreasures[adventurer.id] ?? null;
          const key = `${adventurer.color}:${treasure ?? '?'}`;
          const group = map.get(key) ?? { key, treasure, adventurers: [] as StiAdventurer[] };
          group.adventurers.push(adventurer);
          map.set(key, group);
          return map;
        }, new Map<string, { key: string; treasure: number | null; adventurers: StiAdventurer[] }>())
        .values(),
    ].sort((a, b) => (a.treasure ?? Infinity) - (b.treasure ?? Infinity));
    return (
      <section className="sti-hand" aria-label="ผจญภัยที่ยังไม่ได้วาง">
        <h2 className="sti-hand__title">ผจญภัยของคุณ</h2>
        <ul className="sti-hand__row">
          {groups.map((group) => {
            const first = group.adventurers[0]!;
            const selected = group.adventurers.some(
              (item) => item.id === selectedSetupAdventurerId,
            );
            return (
              <li key={group.key}>
                <button
                  type="button"
                  className="sti-hand__piece"
                  disabled={!view.canAct}
                  aria-pressed={selected}
                  aria-label={`ผจญภัยสมบัติ ${group.treasure ?? 'ไม่ทราบค่า'} เหลือ ${group.adventurers.length} ตัว`}
                  onClick={() => onSelectSetupAdventurer(first.id)}
                >
                  <span className="sti-hand__token">
                    <img src={stiAdventurerSrc(first.color)} alt="" draggable={false} />
                    {group.treasure != null ? (
                      <span className="sti-token__treasure">{group.treasure}</span>
                    ) : null}
                  </span>
                  <span className="sti-hand__count">×{group.adventurers.length}</span>
                </button>
              </li>
            );
          })}
        </ul>
        {onDevAutoPlace ? (
          <Button variant="ghost" size="sm" className="sti-hand__dev" onClick={onDevAutoPlace}>
            DEV · สุ่มวางทั้งหมด
          </Button>
        ) : null}
      </section>
    );
  }

  if (view.phase === 'setup_rafts' && unplacedRafts > 0) {
    return (
      <section className="sti-hand" aria-label="แพที่ยังไม่ได้วาง">
        <h2 className="sti-hand__title">แพของคุณ</h2>
        <ul className="sti-hand__row" aria-label={`เหลือ ${unplacedRafts} ลำ`}>
          {Array.from({ length: unplacedRafts }, (_, index) => (
            <li key={index} className="sti-hand__raft">
              <img src={stiArt.tokens.raft} alt="" draggable={false} />
            </li>
          ))}
        </ul>
      </section>
    );
  }

  if (!view.myAbilities.length) return null;
  const shown = selectedAbility ?? inspected;
  return (
    <section className="sti-hand" aria-label="ความสามารถของคุณ" {...flyAnchor(stiAnchor.hand)}>
      <h2 className="sti-hand__title">ความสามารถ</h2>
      <ul className="sti-hand__row">
        {view.myAbilities.map((ability, index) => {
          const selected = selectedAbility === ability;
          return (
            <li key={`${ability}-${index}`}>
              <button
                type="button"
                className="sti-hand__ability"
                aria-pressed={selected || (!canUseAbility && inspected === ability)}
                onClick={() => {
                  setInspected((current) =>
                    current === ability && !canUseAbility ? null : ability,
                  );
                  if (canUseAbility) onSelectAbility(ability);
                }}
              >
                <img src={stiAbilitySrc(ability)} alt="" draggable={false} />
                <span>{STI_ABILITY_LABEL[ability]}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {/* Always there, so picking a card does not resize the board above. */}
      <p className="sti-hand__about">
        {shown && view.myAbilities.includes(shown)
          ? STI_ABILITY_DESCRIPTION[shown]
          : 'แตะการ์ดเพื่ออ่านความสามารถ'}
      </p>
    </section>
  );
}
