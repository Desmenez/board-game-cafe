import type { BtcTile } from 'shared';
import { cn } from '../../../utils/cn';
import { BTC_COLOR_LABEL_TH, btcImgOnError, btcTileUrl } from '../art';
import { btcTilePlaceholderDataUrl } from '../placeholders';

type Props = {
  tile: Pick<BtcTile, 'color' | 'value'> & { id?: string };
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  dimmed?: boolean;
  /** Face-down: always show tile back — never leak the front. */
  faceDown?: boolean;
  backSrc?: string;
};

const SIZE: Record<NonNullable<Props['size']>, string> = {
  sm: 'h-12 w-9',
  md: 'h-16 w-12',
  lg: 'h-20 w-14',
};

export function BtcCipherTile({ tile, size = 'md', className, dimmed, faceDown, backSrc }: Props) {
  const src = faceDown && backSrc ? backSrc : btcTileUrl(tile);
  const fallback = faceDown
    ? backSrc || btcTilePlaceholderDataUrl(tile.color, tile.value)
    : btcTilePlaceholderDataUrl(tile.color, tile.value);

  return (
    <img
      src={src}
      alt={faceDown ? 'กระเบื้องคว่ำ' : `${BTC_COLOR_LABEL_TH[tile.color]} ${tile.value}`}
      className={cn(
        'rounded-md object-contain shadow-sm',
        SIZE[size],
        dimmed && 'opacity-50',
        className,
      )}
      draggable={false}
      onError={(e) => btcImgOnError(e, fallback)}
    />
  );
}
