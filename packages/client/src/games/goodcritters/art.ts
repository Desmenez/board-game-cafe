import type {
  GoodCrittersActionKind,
  GoodCrittersCritterId,
  GoodCrittersLootCard,
  GoodCrittersLootType,
  GoodCrittersLootValue,
} from 'shared';
import { GOODCRITTERS_CRITTER_LABEL, goodCrittersActionLabelTh } from 'shared';
import { imageMap } from '../../imageMap';

export { GOODCRITTERS_COVER_DATA_URL } from './art/goodCrittersCoverDataUrl';

const gc = imageMap.goodcritters;

export const GC_TITLE = 'GoodCritters';

export function gcCoverUrl(): string {
  return gc.cover;
}

export function gcLootBackUrl(): string {
  return gc.lootBack;
}

export function gcFuzzUrl(): string {
  return gc.theFuzz;
}

export function gcBossRingUrl(): string {
  return gc.bossRing;
}

export function gcBribeUrl(): string {
  return gc.bribe1000;
}

export function gcStandeeUrl(critter: GoodCrittersCritterId): string {
  return gc.standee[critter] ?? '';
}

export function gcLootUrl(card: Pick<GoodCrittersLootCard, 'lootType' | 'value'>): string {
  return gc.loot[`${card.lootType}-${card.value}`] ?? gc.lootBack;
}

export function gcLootUrlByParts(type: GoodCrittersLootType, value: GoodCrittersLootValue): string {
  return gc.loot[`${type}-${value}`] ?? gc.lootBack;
}

export function gcActionUrl(
  critter: GoodCrittersCritterId,
  action: GoodCrittersActionKind,
): string {
  const pack = gc.action[critter];
  if (!pack) return '';
  switch (action) {
    case 'vote_yes':
      return pack.voteYes;
    case 'vote_no':
      return pack.voteNo;
    case 'skim':
      return pack.skim;
    case 'rob':
      return pack.rob;
    case 'guard':
      return pack.guard;
  }
}

export function gcActionBackUrl(critter: GoodCrittersCritterId): string {
  return gc.action[critter]?.back ?? '';
}

export function gcVoteTokenUrl(critter: GoodCrittersCritterId, side: 'yes' | 'no'): string {
  return side === 'yes' ? (gc.voteToken[critter]?.yes ?? '') : (gc.voteToken[critter]?.no ?? '');
}

export function gcCritterLabel(critter: GoodCrittersCritterId): string {
  return GOODCRITTERS_CRITTER_LABEL[critter];
}

export function gcActionLabel(action: GoodCrittersActionKind): string {
  return goodCrittersActionLabelTh(action);
}

export function gcLootAlt(card: Pick<GoodCrittersLootCard, 'lootType' | 'value'>): string {
  return `Loot ${card.lootType} $${card.value.toLocaleString('en-US')}`;
}

export function gcImgOnError(e: { currentTarget: HTMLImageElement }): void {
  const img = e.currentTarget;
  if (img.dataset.gcFallback === '1') return;
  img.dataset.gcFallback = '1';
  img.style.visibility = 'hidden';
}
