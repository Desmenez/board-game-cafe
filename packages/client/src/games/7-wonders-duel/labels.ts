import type { SwdCardDef, SwdResource, SwdWonderDef } from 'shared';

const RESOURCE_GLYPH: Record<SwdResource, string> = {
  wood: 'W',
  clay: 'C',
  stone: 'S',
  glass: 'G',
  papyrus: 'P',
};

export function swdWonderMetaLine(wonder: SwdWonderDef): string {
  return [wonder.vp ? `${wonder.vp} VP` : null, wonder.shields ? `⚔${wonder.shields}` : null]
    .filter(Boolean)
    .join(' · ');
}

/** Compact cost string for wonder tile footers (e.g. `2S 1W 1G`). */
export function swdWonderCostStrip(wonder: SwdWonderDef): string {
  return (Object.entries(wonder.resourceCost) as [SwdResource, number][])
    .filter(([, n]) => n > 0)
    .map(([r, n]) => `${n}${RESOURCE_GLYPH[r]}`)
    .join(' ');
}

/** Compact effect badges for wonder tile footers. */
export function swdWonderEffectBadges(wonder: SwdWonderDef): string[] {
  const badges: string[] = [];
  if (wonder.vp) badges.push(`${wonder.vp}VP`);
  if (wonder.shields) badges.push(`⚔${wonder.shields}`);
  for (const effect of wonder.effects) {
    switch (effect.kind) {
      case 'coins':
        badges.push(`+${effect.amount}🪙`);
        break;
      case 'opponent_loses_coins':
        badges.push(`−${effect.amount}🪙`);
        break;
      case 'extra_turn':
        badges.push('⟳');
        break;
      case 'destroy_color':
        badges.push(`✕${effect.color}`);
        break;
      case 'great_library':
        badges.push('📚');
        break;
      case 'mausoleum':
        badges.push('🏛');
        break;
      case 'produce_one_of':
        badges.push(effect.resources.map((r) => RESOURCE_GLYPH[r]).join('/'));
        break;
      default:
        break;
    }
  }
  return badges;
}

export function cardPreviewCaption(card: SwdCardDef): string {
  const bits = [
    card.coinCost ? `${card.coinCost}🪙` : null,
    card.resourceCost && Object.keys(card.resourceCost).length
      ? Object.entries(card.resourceCost)
          .map(([r, n]) => `${n} ${r}`)
          .join(', ')
      : null,
    card.requiresChain ? `chain ← ${card.requiresChain}` : null,
    card.providesChain ? `chain → ${card.providesChain}` : null,
    card.vp ? `${card.vp} VP` : null,
    card.shields ? `⚔ ${card.shields}` : null,
    card.science ? `🔬 ${card.science}` : null,
  ].filter(Boolean);
  return bits.join(' · ');
}
