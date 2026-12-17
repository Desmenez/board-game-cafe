import type { SpotsTrickDef, SpotsTrickTile } from 'shared';
import { cn } from '../../../utils/cn';
import { spotsImgOnError, spotsTrickStubStyle, spotsTrickUrl } from '../art';

type Props = {
  tiles: SpotsTrickTile[];
  trickDefs: Record<string, SpotsTrickDef>;
  canChoose: boolean;
  onChoose: (trickId: string) => void;
};

const COLOR_LABEL: Record<string, string> = {
  red: 'แดง',
  yellow: 'เหลือง',
  purple: 'ม่วง',
  blue: 'น้ำเงิน',
  green: 'เขียว',
};

export function SpotsTrickRow({ tiles, trickDefs, canChoose, onChoose }: Props) {
  return (
    <div className="flex flex-wrap justify-center gap-2">
      {tiles.map((tile) => {
        const def = trickDefs[tile.trickId];
        if (!def) return null;
        const url = spotsTrickUrl(tile.trickId);
        const stub = spotsTrickStubStyle(def.color);
        const enabled = canChoose && tile.faceUp;

        return (
          <button
            key={tile.trickId}
            type="button"
            disabled={!enabled}
            onClick={() => onChoose(tile.trickId)}
            className={cn(
              'relative w-[4.75rem] overflow-hidden rounded-lg border text-left transition sm:w-24',
              tile.faceUp
                ? 'border-white/25 shadow-sm'
                : 'border-white/10 opacity-50 grayscale',
              enabled && 'hover:scale-[1.04] hover:border-[var(--color-pear)]',
              !enabled && 'cursor-default',
            )}
          >
            <div className="relative aspect-[3/4] w-full" style={stub}>
              {tile.faceUp && url ? (
                <img
                  src={url}
                  alt={def.name}
                  className="absolute inset-0 h-full w-full object-cover"
                  onError={spotsImgOnError}
                />
              ) : null}
              <div
                hidden={tile.faceUp && Boolean(url)}
                className="absolute inset-0 flex flex-col justify-between p-1.5 text-[0.65rem] text-white"
              >
                {tile.faceUp ? (
                  <>
                    <span className="font-semibold leading-tight">{def.name}</span>
                    <span className="opacity-80">{COLOR_LABEL[def.color] ?? def.color}</span>
                  </>
                ) : (
                  <span className="m-auto text-center opacity-70">คว่ำ</span>
                )}
              </div>
              {tile.treats > 0 ? (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-500 px-1 text-[0.65rem] font-bold text-black shadow">
                  +{tile.treats}
                </span>
              ) : null}
            </div>
          </button>
        );
      })}
    </div>
  );
}
