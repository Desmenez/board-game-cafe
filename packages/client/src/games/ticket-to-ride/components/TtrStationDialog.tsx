import type { TtrClaimOption, TtrMapDefinition } from 'shared';
import { ttrCityName } from 'shared';
import { GameDialog } from '../../../components/game-kit';
import { Button } from '../../../components/ui';
import { imageMap } from '../../../imageMap';
import { ttrDistinctOptions, ttrOptionLabel } from '../ttrClaim';

type Props = {
  map: TtrMapDefinition;
  cityId: string;
  options: TtrClaimOption[];
  /** Stations this player still has in stock. */
  stationsLeft: number;
  canAct: boolean;
  onBuild: (option: TtrClaimOption) => void;
  onClose: () => void;
};

/** Pick which cards pay for a station on the chosen city. */
export function TtrStationDialog({
  map,
  cityId,
  options,
  stationsLeft,
  canAct,
  onBuild,
  onClose,
}: Props) {
  const cost = options[0] ? options[0].colorCards + options[0].locomotives : 0;

  return (
    <GameDialog
      open
      onClose={onClose}
      title={`สร้างสถานีที่ ${ttrCityName(map, cityId)}`}
      description={
        options.length > 0
          ? `ราคา ${cost} ใบสีเดียวกัน · สถานีคงเหลือ ${stationsLeft} หลัง · เหลือไม่ได้ใช้ 1 หลัง = ${map.unplacedStationBonus} แต้ม`
          : 'การ์ดบนมือไม่พอสร้างสถานีที่เมืองนี้'
      }
      actions={
        <Button type="button" variant="ghost" onClick={onClose}>
          ปิด
        </Button>
      }
    >
      {options.length > 0 ? (
        <div className="ttr-pay-options">
          {ttrDistinctOptions(options).map((option) => (
            <button
              key={`${option.color}-${option.locomotives}`}
              type="button"
              className="ttr-pay-option"
              disabled={!canAct}
              onClick={() => onBuild(option)}
            >
              <img
                src={
                  imageMap.ticketToRide.trainCards[
                    option.colorCards > 0 ? option.color : 'locomotive'
                  ]
                }
                alt=""
              />
              <span>{ttrOptionLabel(option)}</span>
            </button>
          ))}
        </div>
      ) : null}
    </GameDialog>
  );
}
