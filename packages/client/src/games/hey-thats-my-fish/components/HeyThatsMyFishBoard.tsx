import type { CSSProperties } from 'react';
import {
  HEY_THATS_MY_FISH_CELLS,
  type HeyThatsMyFishArtKey,
  type HeyThatsMyFishColor,
} from 'shared';
import { flyAnchor } from '../../../components/game-kit';
import { HTMF_COLOR_LABEL, htmfAnchor, htmfPenguinSrc, htmfTileSrc } from '../art';
import {
  DEFAULT_HEY_THATS_MY_FISH_LAYOUT,
  HTMF_FIELD_ASPECT,
  HTMF_PENGUIN_ASPECT,
  HTMF_TILE_ASPECT,
  heyThatsMyFishCellCenter,
  type HeyThatsMyFishBoardLayout,
} from '../boardLayout';
import '../hey-thats-my-fish.css';

export type HeyThatsMyFishBoardHex = {
  id: number;
  fish: number;
  artKey: HeyThatsMyFishArtKey | null;
  penguinColor?: HeyThatsMyFishColor | null;
};

export type HeyThatsMyFishBoardPenguin = {
  id: string;
  hexId: number;
  color: HeyThatsMyFishColor;
  mine?: boolean;
  /** The viewer may pick this penguin up now. */
  pickable?: boolean;
  /** How long its walk to `hexId` takes, in ms. */
  walkMs?: number;
};

type Props = {
  layout?: HeyThatsMyFishBoardLayout;
  seaUrl: string;
  hexes: readonly HeyThatsMyFishBoardHex[];
  penguins?: readonly HeyThatsMyFishBoardPenguin[];
  selectedHexId?: number | null;
  legalHexIds?: readonly number[];
  /** The viewer is choosing a tile: tiles that are not legal step back. */
  choosing?: boolean;
  showLabels?: boolean;
  watermark?: string | null;
  onHexClick?: (hexId: number) => void;
};

function tokensFromHexes(hexes: readonly HeyThatsMyFishBoardHex[]): HeyThatsMyFishBoardPenguin[] {
  return hexes.flatMap((hex) =>
    hex.penguinColor ? [{ id: `hex-${hex.id}`, hexId: hex.id, color: hex.penguinColor }] : [],
  );
}

export function HeyThatsMyFishBoard({
  layout = DEFAULT_HEY_THATS_MY_FISH_LAYOUT,
  seaUrl,
  hexes,
  penguins,
  selectedHexId = null,
  legalHexIds = [],
  choosing = false,
  showLabels = false,
  watermark = null,
  onHexClick,
}: Props) {
  const legal = new Set(legalHexIds);
  const tokens = penguins ?? tokensFromHexes(hexes);
  const tokenByHex = new Map(tokens.map((token) => [token.hexId, token] as const));

  return (
    <div
      className="htmf-board htmf-art"
      style={seaUrl.trim() ? { backgroundImage: `url("${seaUrl.trim()}")` } : undefined}
    >
      {seaUrl.trim() ? null : (
        <div className="htmf-board__watermark">
          {watermark ?? 'Paste a sea image URL to calibrate the board'}
        </div>
      )}

      <div className="htmf-board__field" style={{ aspectRatio: HTMF_FIELD_ASPECT }}>
        {HEY_THATS_MY_FISH_CELLS.map((cell) => {
          const hex = hexes[cell.id];
          const point = heyThatsMyFishCellCenter(layout, cell);
          const fish = hex?.fish ?? 0;
          const water = fish === 0;
          const selected = cell.id === selectedHexId;
          const isLegal = legal.has(cell.id);
          const token = tokenByHex.get(cell.id);
          const usable = isLegal || Boolean(token?.pickable) || selected;
          const where = water ? 'น้ำ' : `แผ่น ${fish} ปลา`;
          const who = token
            ? ` · เพนกวินสี${HTMF_COLOR_LABEL[token.color]}${token.mine ? 'ของคุณ' : ''}`
            : '';
          return (
            <button
              key={cell.id}
              type="button"
              className="htmf-hex"
              data-water={water || undefined}
              data-selected={selected || undefined}
              data-legal={isLegal || undefined}
              data-dim={(choosing && !usable && !water) || undefined}
              style={{
                left: `${point.left}%`,
                top: `${point.top}%`,
                width: `${layout.tileWidth}%`,
                aspectRatio: HTMF_TILE_ASPECT,
              }}
              disabled={!onHexClick || (choosing && !usable)}
              onClick={() => onHexClick?.(cell.id)}
              aria-pressed={token?.pickable || selected ? selected : undefined}
              aria-label={`${where} ช่อง ${cell.id + 1}${who}${isLegal ? ' · ไปได้' : ''}`}
              {...flyAnchor(htmfAnchor.hex(cell.id))}
            >
              <img
                key={water ? 'water' : 'ice'}
                className="htmf-hex__image"
                src={htmfTileSrc(hex?.artKey ?? null, fish)}
                alt=""
                draggable={false}
              />
              {isLegal ? <span className="htmf-hex__mark" aria-hidden /> : null}
              {showLabels ? <span className="htmf-hex__label">{cell.id + 1}</span> : null}
            </button>
          );
        })}

        {tokens.map((penguin) => {
          const cell = HEY_THATS_MY_FISH_CELLS[penguin.hexId];
          if (!cell) return null;
          const point = heyThatsMyFishCellCenter(layout, cell);
          return (
            <span
              key={penguin.id}
              className="htmf-penguin"
              data-mine={penguin.mine || undefined}
              data-pickable={penguin.pickable || undefined}
              data-selected={penguin.hexId === selectedHexId || undefined}
              style={
                {
                  left: `${point.left}%`,
                  top: `${point.top}%`,
                  width: `${layout.penguinSize}%`,
                  aspectRatio: HTMF_PENGUIN_ASPECT,
                  '--htmf-walk-ms': `${penguin.walkMs ?? 0}ms`,
                } as CSSProperties
              }
              {...flyAnchor(htmfAnchor.penguin(penguin.id))}
            >
              {/* Remounted on each move so the waddle plays again. */}
              <img
                key={penguin.hexId}
                className="htmf-penguin__image"
                data-walking={penguin.walkMs ? true : undefined}
                src={htmfPenguinSrc(penguin.color)}
                alt=""
                draggable={false}
              />
            </span>
          );
        })}
      </div>
    </div>
  );
}
