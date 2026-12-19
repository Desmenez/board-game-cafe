import { getSwdCard, getSwdProgress, getSwdWonder, type SwdPlayerPublic } from 'shared';
import { PlayerIdentity } from '../../../components/player-avatar';
import { cn } from '../../../utils/cn';
import { swdWonderCostLine, swdWonderMetaLine } from '../labels';
import { SwdArtPreview } from './SwdArtPreview';
import { SwdCardFace } from './SwdCardFace';
import { SwdCardHoverCaption } from './SwdCardHoverCaption';
import { SwdProgressFace } from './SwdProgressFace';
import { SwdPlayerResources } from './SwdPlayerResources';
import { SwdProgressTooltip } from './SwdProgressTooltip';
import { SwdResourceChips } from './SwdResourceChips';
import { SwdWonderFace } from './SwdWonderFace';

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
        'card space-y-3 p-3',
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

      <SwdPlayerResources player={player} />

      <div className="grid grid-cols-2 gap-2">
        {player.wonders.map((w) => {
          const def = getSwdWonder(w.wonderId);
          const meta = swdWonderMetaLine(def);
          const cost = swdWonderCostLine(def);
          return (
            <SwdArtPreview
              key={w.wonderId}
              preview={<SwdWonderFace wonder={def} size="preview" className="!w-full" />}
              caption={
                <div className="space-y-1">
                  <p className="font-medium text-white">{def.name}</p>
                  {meta ? <p>{meta}</p> : null}
                  {!w.built && cost ? <p>ต้องใช้ {cost}</p> : null}
                </div>
              }
            >
              <div className="space-y-1">
                <SwdWonderFace
                  wonder={def}
                  size="md"
                  className="!w-full"
                  built={w.built}
                  dimmed={!w.built}
                  imageWidth={180}
                />
                {meta ? <p className="truncate text-[0.65rem] text-ink-2">{meta}</p> : null}
                {!w.built ? <SwdResourceChips resources={def.resourceCost} /> : null}
              </div>
            </SwdArtPreview>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {player.progress.map((id) => {
          const token = getSwdProgress(id);
          return (
            <SwdProgressTooltip key={id} token={token}>
              <SwdProgressFace token={token} size="md" />
            </SwdProgressTooltip>
          );
        })}
      </div>

      <div className="space-y-1.5">
        {COLORS.map((color) => {
          const group = buildings.filter((c) => c.color === color);
          if (group.length === 0) return null;
          return (
            <div key={color} className="flex flex-wrap gap-1.5">
              {group.map((card) => (
                <SwdArtPreview
                  key={card.id}
                  preview={<SwdCardFace card={card} size="preview" />}
                  caption={<SwdCardHoverCaption card={card} />}
                >
                  <SwdCardFace card={card} size="md" />
                </SwdArtPreview>
              ))}
            </div>
          );
        })}
      </div>
    </section>
  );
}
