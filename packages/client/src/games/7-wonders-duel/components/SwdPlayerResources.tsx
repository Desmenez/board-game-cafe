import {
  playerFixedProduction,
  playerTradeFixed,
  playerWildProducers,
  SWD_RESOURCES,
  type SwdPlayerPublic,
  type SwdResource,
} from 'shared';
import { SWD_RESOURCE_LABEL } from '../labels';
import { SwdResourceChips } from './SwdResourceChips';

function wildLabel(resources: SwdResource[]): string {
  return resources.map((resource) => SWD_RESOURCE_LABEL[resource]).join('/');
}

export function SwdPlayerResources({ player }: { player: SwdPlayerPublic }) {
  const produced = playerFixedProduction(player);
  const wilds = playerWildProducers(player);
  const trade = SWD_RESOURCES.filter((resource) => playerTradeFixed(player).has(resource));
  const hasProduced = SWD_RESOURCES.some((resource) => (produced[resource] ?? 0) > 0);
  const empty = !hasProduced && wilds.length === 0 && trade.length === 0;

  return (
    <div className="space-y-1.5">
      <p className="text-[0.65rem] text-ink-2">ทรัพยากรที่มี</p>
      {empty ? (
        <p className="text-[0.65rem] text-ink-2">ยังไม่มีการ์ดทรัพยากร</p>
      ) : (
        <div className="space-y-1">
          {hasProduced ? <SwdResourceChips resources={produced} /> : null}
          {wilds.length > 0 ? (
            <ul className="flex flex-wrap gap-1">
              {wilds.map((group, index) => (
                <li
                  key={`${group.join('-')}-${index}`}
                  className="rounded border border-white/20 bg-white/10 px-1.5 py-0.5 text-[0.65rem] font-medium leading-none text-ink"
                >
                  1 {wildLabel(group)}
                </li>
              ))}
            </ul>
          ) : null}
          {trade.length > 0 ? (
            <div className="space-y-1">
              <p className="text-[0.6rem] text-ink-2">ซื้อได้ราคา 1</p>
              <ul className="flex flex-wrap gap-1">
                {trade.map((resource) => (
                  <li
                    key={resource}
                    className="rounded border border-dashed border-white/30 px-1.5 py-0.5 text-[0.65rem] font-medium leading-none text-ink-2"
                  >
                    {SWD_RESOURCE_LABEL[resource]}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
