import { getSwdCard, getSwdWonder, type SwdPlayerPublic } from 'shared';
import { PlayerIdentity } from '../../../components/player-avatar';
import { cn } from '../../../utils/cn';
import { SwdCardFace } from './SwdCardFace';
import { swdProgressStubStyle, swdWonderStubStyle } from '../art';

type Props = {
  player: SwdPlayerPublic;
  myId: string;
  isCurrent?: boolean;
  className?: string;
};

const COLORS = ['brown', 'grey', 'blue', 'green', 'yellow', 'red', 'purple'] as const;

export function PlayerTableau({ player, myId, isCurrent, className }: Props) {
  const buildings = player.buildings.map((id) => getSwdCard(id));
  const isMe = player.id === myId;

  return (
    <section
      className={cn(
        'card space-y-2 p-3',
        isCurrent && 'ring-1 ring-[var(--color-pear)]',
        className,
      )}
    >
      <header className="flex flex-wrap items-center justify-between gap-2">
        <PlayerIdentity
          playerId={player.id}
          name={player.name}
          avatarSize={28}
          secondary={isMe ? 'คุณ' : undefined}
        />
        <div className="flex flex-wrap gap-2 text-xs text-ink-2">
          <span>🪙 {player.coins}</span>
          <span>🔬 {player.scienceSymbols.join(' · ') || '—'}</span>
        </div>
      </header>

      <div className="flex flex-wrap gap-1">
        {player.wonders.map((w) => {
          const def = getSwdWonder(w.wonderId);
          const stub = swdWonderStubStyle(w.wonderId);
          return (
            <div
              key={w.wonderId}
              className={cn(
                'rounded px-2 py-1 text-[0.65rem] text-white',
                w.built ? 'opacity-100' : 'opacity-50 outline outline-dashed outline-white/40',
              )}
              style={{ background: stub.background }}
              title={def.name}
            >
              {def.name}
              {w.built ? ' ✓' : ''}
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-1">
        {player.progress.map((id) => {
          const stub = swdProgressStubStyle(id);
          return (
            <span
              key={id}
              className="rounded-full px-2 py-0.5 text-[0.6rem] text-white"
              style={{ background: stub.background }}
            >
              {stub.label}
            </span>
          );
        })}
      </div>

      <div className="space-y-1">
        {COLORS.map((color) => {
          const group = buildings.filter((c) => c.color === color);
          if (group.length === 0) return null;
          return (
            <div key={color} className="flex flex-wrap gap-1">
              {group.map((card) => (
                <SwdCardFace key={card.id} card={card} compact />
              ))}
            </div>
          );
        })}
      </div>
    </section>
  );
}
