import { useState } from 'react';
import type { SpotsTrickDef, SpotsTrickTile } from 'shared';
import { spotsTrickStubStyle, spotsTrickUrl } from '../art';
import { spotsTrickBlurb } from '../labels';

type Props = {
  tiles: SpotsTrickTile[];
  trickDefs: Record<string, SpotsTrickDef>;
  canChoose: boolean;
  /** The trick the viewer has picked but not yet confirmed. */
  selectedId?: string | null;
  /** The trick being carried out this turn. */
  activeId?: string | null;
  onChoose: (trickId: string) => void;
};

type TileProps = {
  tile: SpotsTrickTile;
  def: SpotsTrickDef;
  canChoose: boolean;
  selected: boolean;
  active: boolean;
  onChoose: (trickId: string) => void;
};

function SpotsTrickTileButton({ tile, def, canChoose, selected, active, onChoose }: TileProps) {
  const url = spotsTrickUrl(tile.trickId);
  const enabled = canChoose && tile.faceUp;
  const blurb = spotsTrickBlurb(def);
  const [artFailed, setArtFailed] = useState(false);
  const showArt = tile.faceUp && Boolean(url) && !artFailed;

  return (
    <button
      type="button"
      className="spots-trick"
      data-face={tile.faceUp ? 'up' : 'down'}
      data-active={active}
      disabled={!enabled}
      aria-pressed={enabled ? selected : undefined}
      aria-label={tile.faceUp ? `${def.name} — ${blurb.th}` : `${def.name} (คว่ำ)`}
      onClick={() => onChoose(tile.trickId)}
    >
      {showArt ? <img src={url} alt="" onError={() => setArtFailed(true)} /> : null}

      {/* Stub only for face-down or failed Cloudinary load — never behind the PNG. */}
      {!showArt ? (
        <span className="spots-trick__stub" style={spotsTrickStubStyle(def.color)}>
          {tile.faceUp ? (
            <span className="spots-trick__text">
              <b>{def.name}</b>
              <span>{blurb.th}</span>
              <span>{blurb.en}</span>
            </span>
          ) : (
            <span className="spots-trick__down">คว่ำ</span>
          )}
        </span>
      ) : (
        /* Rule text only — name is already on the ribbon in the art. */
        <span className="spots-trick__text spots-trick__text--art">
          <span>{blurb.th}</span>
          <span>{blurb.en}</span>
        </span>
      )}

      {tile.treats > 0 ? <span className="spots-trick__treats">+{tile.treats}</span> : null}
    </button>
  );
}

export function SpotsTrickRow({
  tiles,
  trickDefs,
  canChoose,
  selectedId,
  activeId,
  onChoose,
}: Props) {
  return (
    <div className="spots-tricks" role="group" aria-label="ทริก">
      {tiles.map((tile) => {
        const def = trickDefs[tile.trickId];
        if (!def) return null;
        return (
          <SpotsTrickTileButton
            key={tile.trickId}
            tile={tile}
            def={def}
            canChoose={canChoose}
            selected={selectedId === tile.trickId}
            active={activeId === tile.trickId}
            onChoose={onChoose}
          />
        );
      })}
    </div>
  );
}
