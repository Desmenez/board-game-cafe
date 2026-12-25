import type { GoodCrittersLootCard } from 'shared';
import { cn } from '../../../utils/cn';
import { gcImgOnError, gcLootAlt, gcLootUrl } from '../art';

type Props = {
  card: GoodCrittersLootCard;
  selected?: boolean;
  onClick?: () => void;
  className?: string;
  size?: 'sm' | 'md';
};

export function GcLootCard({ card, selected, onClick, className, size = 'md' }: Props) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cn(
        'overflow-hidden rounded-md border border-[var(--border-1)] bg-[var(--bg-elevated)] shadow-sm transition',
        size === 'sm' ? 'h-16 w-11' : 'h-24 w-16',
        onClick && 'cursor-pointer hover:brightness-110',
        selected && 'ring-2 ring-[var(--accent)]',
        className,
      )}
    >
      <img
        src={gcLootUrl(card)}
        alt={gcLootAlt(card)}
        className="h-full w-full object-cover"
        onError={gcImgOnError}
        draggable={false}
      />
    </Tag>
  );
}
