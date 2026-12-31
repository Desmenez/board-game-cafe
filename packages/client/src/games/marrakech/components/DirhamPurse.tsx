import { flyAnchor } from '../../../components/game-kit';
import { imageMap } from '../../../imageMap';
import { cn } from '../../../utils/cn';
import { mkAnchor } from '../marrakechFlights';

type Props = {
  dirhams: number;
  /** Set on a player's own purse so tribute coins fly out of and into it. */
  playerId?: string;
  size?: 'md' | 'lg';
  className?: string;
};

/** Current cash only; final score adds visible rug squares elsewhere. */
export function DirhamPurse({ dirhams, playerId, size = 'md', className }: Props) {
  return (
    <span
      className={cn('mk-purse', className)}
      data-size={size}
      role="img"
      aria-label={`${dirhams} Dirham`}
    >
      <img
        src={imageMap.marrakech.coin5}
        alt=""
        className="mk-purse__coin"
        draggable={false}
        {...(playerId ? flyAnchor(mkAnchor.purse(playerId)) : null)}
      />
      <span className="mk-purse__total" aria-hidden>
        {dirhams}
      </span>
    </span>
  );
}
