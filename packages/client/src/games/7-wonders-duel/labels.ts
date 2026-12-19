import { SWD_RESOURCES, type SwdCardDef, type SwdResource, type SwdResources, type SwdWonderDef } from 'shared';

export const SWD_RESOURCE_LABEL: Record<SwdResource, string> = {
  wood: 'ไม้',
  clay: 'ดิน',
  stone: 'หิน',
  glass: 'แก้ว',
  papyrus: 'กระดาษ',
};

export function swdWonderMetaLine(wonder: SwdWonderDef): string {
  return [wonder.vp ? `${wonder.vp} VP` : null, wonder.shields ? `⚔${wonder.shields}` : null]
    .filter(Boolean)
    .join(' · ');
}

export function swdWonderCostLine(wonder: SwdWonderDef): string {
  return Object.entries(wonder.resourceCost)
    .map(([resource, amount]) => `${amount} ${SWD_RESOURCE_LABEL[resource as SwdResource]}`)
    .join(' · ');
}

export function resourcesFromTrade(
  tradeByResource: Partial<Record<SwdResource, { units: number }>>,
): SwdResources {
  const out: SwdResources = {};
  for (const resource of SWD_RESOURCES) {
    const units = tradeByResource[resource]?.units ?? 0;
    if (units > 0) out[resource] = units;
  }
  return out;
}

export function cardPreviewCaption(card: SwdCardDef): string {
  const trade = card.effects.find((effect) => effect.kind === 'trade');
  const bits = [
    card.coinCost ? `${card.coinCost} เหรียญ` : null,
    card.resourceCost && Object.keys(card.resourceCost).length
      ? Object.entries(card.resourceCost)
          .map(([r, n]) => `${n} ${SWD_RESOURCE_LABEL[r as SwdResource]}`)
          .join(', ')
      : null,
    card.produces && Object.keys(card.produces).length
      ? `ผลิต ${Object.entries(card.produces)
          .map(([r, n]) => `${n} ${SWD_RESOURCE_LABEL[r as SwdResource]}`)
          .join(', ')}`
      : null,
    card.produceOneOf?.length
      ? `ผลิต ${card.produceOneOf.map((r) => SWD_RESOURCE_LABEL[r]).join('/')}`
      : null,
    trade && trade.kind === 'trade'
      ? `ซื้อ ${trade.resources.map((r) => SWD_RESOURCE_LABEL[r]).join('/')} ราคาคงที่`
      : null,
    card.requiresChain ? `chain ← ${card.requiresChain}` : null,
    card.providesChain ? `chain → ${card.providesChain}` : null,
    card.vp ? `${card.vp} VP` : null,
    card.shields ? `⚔ ${card.shields}` : null,
    card.science ? `🔬 ${card.science}` : null,
  ].filter(Boolean);
  return bits.join(' · ');
}
