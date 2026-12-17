import { useState } from 'react';
import type { SpotsTrickDef, SpotsTrickTile } from 'shared';
import { cn } from '../../../utils/cn';
import { spotsTrickStubStyle, spotsTrickUrl } from '../art';
import { spotsTrickBlurb } from '../labels';

type Props = {
  tiles: SpotsTrickTile[];
  trickDefs: Record<string, SpotsTrickDef>;
  canChoose: boolean;
  onChoose: (trickId: string) => void;
};

type TileProps = {
  tile: SpotsTrickTile;
  def: SpotsTrickDef;
  canChoose: boolean;
  onChoose: (trickId: string) => void;
};

function SpotsTrickTileButton({ tile, def, canChoose, onChoose }: TileProps) {
  const url = spotsTrickUrl(tile.trickId);
  const stub = spotsTrickStubStyle(def.color);
  const enabled = canChoose && tile.faceUp;
  const blurb = spotsTrickBlurb(def);
  const [artFailed, setArtFailed] = useState(false);
  const showArt = tile.faceUp && Boolean(url) && !artFailed;

  return (
    <button
      type="button"
      disabled={!enabled}
      onClick={() => onChoose(tile.trickId)}
      className={cn(
        'relative w-32 overflow-hidden rounded-md bg-transparent text-left transition sm:w-40',
        'border border-transparent',
        tile.faceUp ? '' : 'opacity-60',
        enabled &&
          'hover:scale-[1.02] hover:border-[var(--color-pear)]/70 focus-visible:border-[var(--color-pear)]',
        !enabled && 'cursor-default',
      )}
    >
      <div className="relative aspect-[454/320] w-full bg-transparent">
        {tile.faceUp && url && !artFailed ? (
          <img
            src={url}
            alt={def.name}
            className="absolute inset-0 h-full w-full object-contain"
            onError={() => setArtFailed(true)}
          />
        ) : null}

        {/* Stub only for face-down or failed Cloudinary load — never behind the PNG. */}
        <div
          hidden={showArt}
          className="absolute inset-0 rounded-md"
          style={stub}
        >
          {tile.faceUp ? (
            <div className="flex h-full w-[56%] flex-col justify-center gap-0.5 p-2 text-white">
              <p className="truncate text-[0.7rem] font-bold leading-tight sm:text-xs">
                {def.name}
              </p>
              <p className="line-clamp-2 text-[0.58rem] leading-snug sm:text-[0.65rem]">
                {blurb.th}
              </p>
              <p className="line-clamp-2 text-[0.55rem] leading-snug opacity-80 sm:text-[0.6rem]">
                {blurb.en}
              </p>
            </div>
          ) : (
            <span className="flex h-full items-center justify-center text-xs text-white/70">
              คว่ำ
            </span>
          )}
        </div>

        {/* Rule text only — name is already on the ribbon in the art. */}
        {showArt ? (
          <div className="pointer-events-none absolute inset-y-[8%] left-[4%] z-[1] flex w-[56%] flex-col justify-center gap-0.5 pr-1 text-[color:#3a2f24]">
            <p className="line-clamp-2 text-[0.58rem] leading-snug sm:text-[0.65rem]">
              {blurb.th}
            </p>
            <p className="line-clamp-2 text-[0.55rem] leading-snug opacity-80 sm:text-[0.6rem]">
              {blurb.en}
            </p>
          </div>
        ) : null}

        {tile.treats > 0 ? (
          <span className="absolute right-1 top-1 z-[2] flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-500 px-1 text-[0.65rem] font-bold text-black shadow">
            +{tile.treats}
          </span>
        ) : null}
      </div>
    </button>
  );
}

export function SpotsTrickRow({ tiles, trickDefs, canChoose, onChoose }: Props) {
  return (
    <div className="flex flex-wrap justify-center gap-2">
      {tiles.map((tile) => {
        const def = trickDefs[tile.trickId];
        if (!def) return null;
        return (
          <SpotsTrickTileButton
            key={tile.trickId}
            tile={tile}
            def={def}
            canChoose={canChoose}
            onChoose={onChoose}
          />
        );
      })}
    </div>
  );
}
