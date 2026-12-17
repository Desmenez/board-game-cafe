import type { SwdCardDef, SwdWonderDef } from 'shared';

export function swdWonderMetaLine(wonder: SwdWonderDef): string {
  return [wonder.vp ? `${wonder.vp} VP` : null, wonder.shields ? `⚔${wonder.shields}` : null]
    .filter(Boolean)
    .join(' · ');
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
