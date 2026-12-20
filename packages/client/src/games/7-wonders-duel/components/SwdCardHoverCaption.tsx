import type { SwdCardDef, SwdResource, SwdResources } from 'shared';
import { SwdResourceChips } from './SwdResourceChips';

function resourcesFromList(resources: SwdResource[]): SwdResources {
  const out: SwdResources = {};
  for (const resource of resources) out[resource] = 1;
  return out;
}

function hasResources(resources: SwdResources | undefined): boolean {
  return Boolean(resources && Object.values(resources).some((n) => (n ?? 0) > 0));
}

export function SwdCardHoverCaption({ card }: { card: SwdCardDef }) {
  const trade = card.effects.find((effect) => effect.kind === 'trade');
  const coinsNow = card.effects.find((effect) => effect.kind === 'coins');
  const costBits = [
    card.coinCost ? `${card.coinCost} เหรียญ` : null,
    hasResources(card.resourceCost) ? null : card.coinCost ? null : 'ฟรี',
  ].filter(Boolean);

  return (
    <div className="space-y-1.5 text-left">
      <p className="font-semibold text-white">{card.name}</p>

      <div className="space-y-1">
        <p className="text-[0.65rem] text-white/60">ต้นทุน</p>
        {costBits.length > 0 ? <p>{costBits.join(' · ')}</p> : null}
        {hasResources(card.resourceCost) ? (
          <SwdResourceChips resources={card.resourceCost} />
        ) : null}
      </div>

      {hasResources(card.produces) ? (
        <div className="space-y-1">
          <p className="text-[0.65rem] text-white/60">ผลิต</p>
          <SwdResourceChips resources={card.produces!} />
        </div>
      ) : null}

      {card.produceOneOf && card.produceOneOf.length > 0 ? (
        <div className="space-y-1">
          <p className="text-[0.65rem] text-white/60">ผลิตอย่างใดอย่างหนึ่ง</p>
          <SwdResourceChips resources={resourcesFromList(card.produceOneOf)} />
        </div>
      ) : null}

      {trade && trade.kind === 'trade' ? (
        <div className="space-y-1">
          <p className="text-[0.65rem] text-white/60">ซื้อได้ราคาคงที่</p>
          <SwdResourceChips resources={resourcesFromList(trade.resources)} />
        </div>
      ) : null}

      {coinsNow && coinsNow.kind === 'coins' ? <p>ได้ {coinsNow.amount} เหรียญ</p> : null}

      {card.vp || card.shields || card.science || card.requiresChain || card.providesChain ? (
        <p className="text-white/80">
          {[
            card.vp ? `${card.vp} VP` : null,
            card.shields ? `⚔ ${card.shields}` : null,
            card.science ? `🔬 ${card.science}` : null,
            card.requiresChain ? `chain ← ${card.requiresChain}` : null,
            card.providesChain ? `chain → ${card.providesChain}` : null,
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
      ) : null}
    </div>
  );
}
