import { SWD_RESOURCES, type SwdResource, type SwdResources } from 'shared';
import { cn } from '../../../utils/cn';
import { SWD_RESOURCE_LABEL } from '../labels';

const CHIP_CLASS: Record<SwdResource, string> = {
  wood: 'bg-[#8B5A2B] text-white',
  clay: 'bg-[#C2410C] text-white',
  stone: 'bg-[#6B7280] text-white',
  glass: 'bg-[#0284C7] text-white',
  papyrus: 'bg-[#CA8A04] text-stone-950',
};

export function SwdResourceChips({
  resources,
  emptyLabel,
  className,
}: {
  resources: SwdResources;
  emptyLabel?: string;
  className?: string;
}) {
  const entries = SWD_RESOURCES.filter((resource) => (resources[resource] ?? 0) > 0);
  if (entries.length === 0) {
    return emptyLabel ? <p className="text-[0.65rem] text-ink-2">{emptyLabel}</p> : null;
  }
  return (
    <ul className={cn('flex flex-wrap gap-1', className)}>
      {entries.map((resource) => (
        <li
          key={resource}
          className={cn(
            'rounded px-1.5 py-0.5 text-[0.65rem] font-medium leading-none',
            CHIP_CLASS[resource],
          )}
        >
          {resources[resource]} {SWD_RESOURCE_LABEL[resource]}
        </li>
      ))}
    </ul>
  );
}
