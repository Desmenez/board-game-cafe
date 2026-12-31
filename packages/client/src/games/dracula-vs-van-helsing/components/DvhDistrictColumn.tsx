import {
  DVH_COLOR_HEX,
  dvhHumansInDistrict,
  type DvhDistrictIndex,
  type DvhDistrictState,
  type DvhViewCard,
} from 'shared';
import { cn } from '../../../utils/cn';
import { dvhImgOnError, dvhTokenUrl } from '../art';
import { DvhCardFace } from './DvhCardFace';
import { dvhTokenPlaceholderDataUrl } from '../placeholders';

type Props = {
  index: DvhDistrictIndex;
  district: DvhDistrictState;
  opponentCard: DvhViewCard;
  ownCard: DvhViewCard;
  showOwnOnBoard: boolean;
  selected?: boolean;
  opponentSelected?: boolean;
  onSelectOwn?: () => void;
  onSelectOpponent?: () => void;
  highlight?: boolean;
};

export function DvhDistrictColumn({
  index,
  district,
  opponentCard,
  ownCard,
  showOwnOnBoard,
  selected,
  opponentSelected,
  onSelectOwn,
  onSelectOpponent,
  highlight,
}: Props) {
  const humans = dvhHumansInDistrict(district);
  const vampires = district.vampires;

  return (
    <div
      className={cn(
        'dvh-district flex min-w-0 flex-1 flex-col items-center gap-1 rounded-lg px-0.5 py-0.5 sm:gap-1.5 sm:py-1',
        highlight && 'bg-[var(--bg-elevated)] ring-1 ring-[var(--border-1)]',
      )}
      data-dvh-district={index}
    >
      <span className="text-[0.65rem] font-semibold text-[var(--text-muted)] sm:text-xs">
        เขต {index + 1}
      </span>

      <DvhCardFace
        card={opponentCard}
        size="sm"
        selected={opponentSelected}
        onClick={onSelectOpponent}
        aria-label={`คู่แข่ง เขต ${index + 1}`}
      />

      <div className="flex flex-wrap items-center justify-center gap-0.5" aria-label="ชาวเมือง">
        {Array.from({ length: humans }, (_, i) => (
          <img
            key={`h-${i}`}
            src={dvhTokenUrl('human')}
            alt=""
            className="h-4 w-4 rounded-full sm:h-5 sm:w-5"
            onError={dvhImgOnError(dvhTokenPlaceholderDataUrl('human'))}
          />
        ))}
        {Array.from({ length: vampires }, (_, i) => (
          <img
            key={`v-${i}`}
            src={dvhTokenUrl('vampire')}
            alt=""
            className="h-4 w-4 rounded-full sm:h-5 sm:w-5"
            onError={dvhImgOnError(dvhTokenPlaceholderDataUrl('vampire'))}
          />
        ))}
      </div>

      {showOwnOnBoard ? (
        <DvhCardFace
          card={ownCard}
          size="sm"
          selected={selected}
          onClick={onSelectOwn}
          aria-label={`การ์ดคุณ เขต ${index + 1}`}
        />
      ) : (
        <div
          className="flex h-[4.25rem] w-[3rem] items-center justify-center rounded-md border border-dashed border-[var(--border-1)] text-[0.65rem] text-[var(--text-muted)] sm:h-[4.75rem] sm:w-[3.35rem]"
          style={{ boxShadow: `inset 0 0 0 1px ${DVH_COLOR_HEX.purple}22` }}
          aria-hidden
        >
          {index + 1}
        </div>
      )}
    </div>
  );
}
