import {
  SPOTS_DOG_ART_HEIGHT,
  SPOTS_DOG_ART_WIDTH,
  type SpotsDieValue,
  type SpotsDogDef,
  type SpotsDogInstance,
} from 'shared';
import { Dice } from '../../../components/ui';
import { spotsDogBlueUrl, spotsDogGreyUrl, spotsDogStubStyle, spotsImgOnError } from '../art';

/** Live Cloudinary dog faces are 342×243 WebP. */
export const SPOTS_DOG_ART_ASPECT = `${SPOTS_DOG_ART_WIDTH} / ${SPOTS_DOG_ART_HEIGHT}`;

type Props = {
  dog: SpotsDogInstance;
  def: SpotsDogDef;
  /** Highlight empty spots that match this face (during placement). */
  highlightValue?: SpotsDieValue | null;
  onSpotClick?: (spotIndex: number) => void;
};

export function SpotsDogCard({ dog, def, highlightValue, onSpotClick }: Props) {
  const url = dog.scored ? spotsDogBlueUrl(dog.dogId) : spotsDogGreyUrl(dog.dogId);

  return (
    <div className="spots-dog" data-scored={dog.scored}>
      <div
        className="spots-dog__art"
        style={{ ...spotsDogStubStyle(dog.scored), aspectRatio: SPOTS_DOG_ART_ASPECT }}
      >
        {url ? <img src={url} alt={def.name} onError={spotsImgOnError} /> : null}
        <div hidden={Boolean(url)} className="spots-dog__stub">
          <span>{def.name}</span>
          <small>{dog.scored ? 'scored' : 'grey'}</small>
        </div>
        {!dog.scored && def.pawprints > 0 ? (
          <span className="spots-dog__paw">paw×{def.pawprints}</span>
        ) : null}
      </div>

      {!dog.scored ? (
        <div className="spots-dog__spots">
          {def.spots.map((need, spotIndex) => {
            const placed = dog.placedDice[spotIndex];
            const match = highlightValue != null && placed == null && need === highlightValue;
            const clickable = Boolean(onSpotClick) && match;

            return (
              <button
                key={spotIndex}
                type="button"
                className="spots-spot"
                data-filled={placed != null}
                data-match={match}
                disabled={!clickable}
                onClick={() => onSpotClick?.(spotIndex)}
                aria-label={placed != null ? `วางแล้ว ${placed}` : `ช่องว่างแต้ม ${need}`}
              >
                {placed != null ? <Dice value={placed} size="sm" /> : need}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="spots-dog__scored">scored</div>
      )}
    </div>
  );
}
