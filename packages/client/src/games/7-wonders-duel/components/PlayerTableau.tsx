import {
  getSwdCard,
  getSwdProgress,
  getSwdWonder,
  playerFixedProduction,
  type SwdPlayerPublic,
} from 'shared';
import { PlayerIdentity } from '../../../components/player-avatar';
import { cn } from '../../../utils/cn';
import {
  swdWonderCostLine,
  swdWonderCostStrip,
  swdWonderEffectBadges,
  swdWonderMetaLine,
} from '../labels';
import { BuiltCardsTableau } from './BuiltCardsTableau';
import { SwdArtPreview } from './SwdArtPreview';
import { SwdPlayerResources } from './SwdPlayerResources';
import { SwdProgressFace } from './SwdProgressFace';
import { SwdProgressTooltip } from './SwdProgressTooltip';
import { SwdWonderFace } from './SwdWonderFace';

type Props = {
  player: SwdPlayerPublic;
  myId: string;
  isCurrent?: boolean;
  /** When true, wonder tiles are selectable (wonder build / draft contexts). */
  selectableWonderIds?: string[];
  selectedWonderId?: string | null;
  onSelectWonder?: (wonderId: string | null) => void;
  className?: string;
};

function resourceSummary(player: SwdPlayerPublic): string {
  const prod = playerFixedProduction(player);
  const parts = (Object.entries(prod) as [string, number][])
    .filter(([, n]) => n > 0)
    .map(([r, n]) => `${n}${r[0]!.toUpperCase()}`);
  return parts.length ? parts.join(' ') : '—';
}

function shieldCount(player: SwdPlayerPublic): number {
  let shields = 0;
  for (const id of player.buildings) {
    shields += getSwdCard(id).shields;
  }
  for (const w of player.wonders) {
    if (!w.built) continue;
    shields += getSwdWonder(w.wonderId).shields;
  }
  return shields;
}

function blueVp(player: SwdPlayerPublic): number {
  return player.buildings.reduce((sum, id) => {
    const card = getSwdCard(id);
    return sum + (card.color === 'blue' ? card.vp : 0);
  }, 0);
}

export function PlayerTableau({
  player,
  myId,
  isCurrent,
  selectableWonderIds,
  selectedWonderId,
  onSelectWonder,
  className,
}: Props) {
  const buildings = player.buildings.map((id) => getSwdCard(id));
  const isMe = player.id === myId;
  const selectable = new Set(selectableWonderIds ?? []);

  return (
    <section
      className={cn(
        'card flex min-h-0 flex-col gap-1.5 overflow-visible p-2 sm:gap-2 sm:p-2.5',
        isCurrent &&
          'shadow-[0_0_0_1px_rgba(251,191,36,0.55),0_0_18px_rgba(245,158,11,0.35)] ring-1 ring-amber-400/70',
        className,
      )}
    >
      <header className="flex items-start justify-between gap-2">
        <PlayerIdentity
          playerId={player.id}
          name={player.name}
          avatarSize={28}
          secondary={isMe ? 'คุณ' : undefined}
        />
        <div className="flex max-w-[55%] flex-col items-end gap-0.5 text-[0.65rem] leading-tight text-ink-2">
          <div className="flex flex-wrap justify-end gap-x-2 gap-y-0.5">
            <span title="Coins">🪙 {player.coins}</span>
            <span title="Military shields">⚔ {shieldCount(player)}</span>
            <span title="Civilian VP from blue cards">★ {blueVp(player)}</span>
          </div>
          <div className="flex flex-wrap justify-end gap-x-2 gap-y-0.5">
            <span title="Resources" className="truncate">
              {resourceSummary(player)}
            </span>
            <span title="Science">🔬 {player.scienceSymbols.join('·') || '—'}</span>
          </div>
        </div>
      </header>

      <SwdPlayerResources player={player} />

      {player.progress.length > 0 ? (
        <div className="flex flex-wrap gap-1">
          {player.progress.map((id) => {
            const token = getSwdProgress(id);
            return (
              <SwdProgressTooltip key={id} token={token}>
                <SwdProgressFace token={token} size="sm" className="!h-8 !w-8" />
              </SwdProgressTooltip>
            );
          })}
        </div>
      ) : null}

      <BuiltCardsTableau buildings={buildings} />

      <div className="space-y-1">
        <h3 className="text-[0.6rem] font-semibold tracking-[0.14em] text-ink-2 uppercase">
          Wonders
        </h3>
        <div className="grid grid-cols-2 gap-2">
          {player.wonders.map((w) => {
            const def = getSwdWonder(w.wonderId);
            const meta = swdWonderMetaLine(def);
            const cost = swdWonderCostStrip(def);
            const costLine = swdWonderCostLine(def);
            const badges = swdWonderEffectBadges(def);
            const canSelect = selectable.has(w.wonderId) && Boolean(onSelectWonder);
            const selected = selectedWonderId === w.wonderId;
            return (
              <SwdArtPreview
                key={w.wonderId}
                preview={<SwdWonderFace wonder={def} size="preview" className="!w-full" />}
                caption={
                  <div className="space-y-1">
                    <p className="font-medium text-white">{def.name}</p>
                    {meta ? <p>{meta}</p> : null}
                    {!w.built && costLine ? <p>ต้องใช้ {costLine}</p> : null}
                  </div>
                }
              >
                <div className="min-w-0">
                  <SwdWonderFace
                    wonder={def}
                    size="md"
                    className="!w-full"
                    built={w.built}
                    dimmed={!w.built && !canSelect}
                    selected={selected}
                    showCostStrip
                    costStrip={cost}
                    effectBadges={badges}
                    imageWidth={200}
                    onClick={
                      canSelect ? () => onSelectWonder?.(selected ? null : w.wonderId) : undefined
                    }
                  />
                </div>
              </SwdArtPreview>
            );
          })}
        </div>
      </div>
    </section>
  );
}
