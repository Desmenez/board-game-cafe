import { ChevronDown, ChevronUp, Replace } from 'lucide-react';
import type { CsFilesPlayerView, CsFilesSceneTile } from 'shared';
import { CS_FILES_MAX_ROUNDS } from '../lib/csFilesCards';

type Props = {
  gameState: CsFilesPlayerView;
  isForensic: boolean;
  open: boolean;
  onToggleOpen: () => void;
  onPlacePin: (tileId: string, optionIndex: number) => void;
  onReplaceSituation: (tileId: string) => void;
};

function tileTitle(tile: CsFilesSceneTile) {
  if (tile.kind === 'location') return 'สถานที่เกิดเหตุ';
  if (tile.kind === 'causeOfDeath') return 'สาเหตุการตาย';
  return tile.label;
}

function Tile({
  tile,
  needsPin,
  canPlace,
  incoming = false,
  onPlacePin,
  onReplace,
}: {
  tile: CsFilesSceneTile;
  needsPin: boolean;
  canPlace: boolean;
  /** The new tile, waiting for an old one to make room. */
  incoming?: boolean;
  onPlacePin?: (optionIndex: number) => void;
  onReplace?: () => void;
}) {
  return (
    <article
      className="csf-tile"
      data-kind={tile.kind}
      data-needs={(needsPin && tile.pinIndex == null) || undefined}
      data-incoming={incoming || undefined}
    >
      <header className="csf-tile__head">
        <h3 className="csf-tile__title">{tileTitle(tile)}</h3>
        {incoming ? <span className="csf-tile__new">แผ่นใหม่</span> : null}
      </header>
      <ul className="csf-tile__options">
        {tile.options.map((option, index) => {
          const pinned = tile.pinIndex === index;
          const body = (
            <>
              {pinned ? (
                // Keyed by where it sits, so moving the pin drops it again.
                <span key={index} className="csf-pin" aria-hidden />
              ) : (
                <span className="csf-tile__hole" aria-hidden />
              )}
              <span className="csf-tile__text">{option}</span>
            </>
          );
          return (
            <li key={`${tile.id}-${index}`}>
              {canPlace && needsPin ? (
                <button
                  type="button"
                  className="csf-tile__option"
                  data-pinned={pinned || undefined}
                  aria-pressed={pinned}
                  onClick={() => onPlacePin?.(index)}
                >
                  {body}
                </button>
              ) : (
                <span className="csf-tile__option" data-pinned={pinned || undefined}>
                  {body}
                  {pinned ? <span className="sr-only"> (หมุด)</span> : null}
                </span>
              )}
            </li>
          );
        })}
      </ul>
      {onReplace ? (
        <button type="button" className="csf-tile__replace" onClick={onReplace}>
          <Replace size={14} aria-hidden />
          แทนที่แผ่นนี้
        </button>
      ) : null}
    </article>
  );
}

/**
 * The forensic scientist's clues: where it happened, how the victim died and four
 * situation tiles, each with one pin. Folds down to just the pinned answers.
 */
export function CsFilesScene({
  gameState: gs,
  isForensic,
  open,
  onToggleOpen,
  onPlacePin,
  onReplaceSituation,
}: Props) {
  const tiles = gs.sceneTiles ?? [];
  const needing = new Set(gs.tilesNeedingPin ?? []);
  const placing = gs.phase === 'investigation' && gs.investigationSubPhase === 'placing_pins';
  const replacing =
    gs.phase === 'investigation' && gs.investigationSubPhase === 'replacing_situation';
  const pending = replacing ? (gs.pendingSituationTile ?? null) : null;
  const order = { location: 0, causeOfDeath: 1, situation: 2 } as const;
  const sorted = [...tiles].sort((a, b) => order[a.kind] - order[b.kind]);

  return (
    <section className="csf-scene" data-open={open} aria-label="แผ่นสถานการณ์">
      <header className="csf-scene__head">
        <h2 className="csf-scene__title">
          คำใบ้จากนักนิติฯ
          <span className="csf-scene__round">
            รอบ {gs.investigationRound ?? 1}/{CS_FILES_MAX_ROUNDS}
          </span>
        </h2>
        <button
          type="button"
          className="csf-scene__toggle"
          aria-expanded={open}
          onClick={onToggleOpen}
        >
          {open ? <ChevronUp size={16} aria-hidden /> : <ChevronDown size={16} aria-hidden />}
          {open ? 'ย่อ' : 'ดูทุกตัวเลือก'}
        </button>
      </header>

      {open ? (
        <div className="csf-scene__tiles">
          {pending ? <Tile tile={pending} needsPin={false} canPlace={false} incoming /> : null}
          {sorted.map((tile) => (
            <Tile
              key={tile.id}
              tile={tile}
              needsPin={placing && needing.has(tile.id)}
              canPlace={isForensic && placing}
              onPlacePin={(index) => onPlacePin(tile.id, index)}
              onReplace={
                pending && isForensic && tile.kind === 'situation'
                  ? () => onReplaceSituation(tile.id)
                  : undefined
              }
            />
          ))}
        </div>
      ) : (
        <ul className="csf-scene__summary">
          {sorted.map((tile) => (
            <li key={tile.id} className="csf-clue" data-kind={tile.kind}>
              <span className="csf-clue__label">{tileTitle(tile)}</span>
              <span className="csf-clue__value">
                {tile.pinIndex != null ? tile.options[tile.pinIndex] : '—'}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
