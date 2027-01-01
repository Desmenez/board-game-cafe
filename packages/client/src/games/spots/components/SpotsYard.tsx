import { SPOTS_YARD_SAFE_MAX, type SpotsDieValue } from 'shared';
import { Dice } from '../../../components/ui';
import { spotsYardImgOnError, spotsYardUrl } from '../art';
import { SpotsTreat } from './SpotsTreat';

type Props = {
  yard: SpotsDieValue[];
  yardTotal: number;
  treats: number;
  /** Seat index in playerOrder (0–3) → yard-1…yard-4 art. */
  seatIndex?: number;
};

export function SpotsYard({ yard, yardTotal, treats, seatIndex = 0 }: Props) {
  const busted = yardTotal > SPOTS_YARD_SAFE_MAX;
  const nearBust = !busted && yardTotal >= SPOTS_YARD_SAFE_MAX - 1;
  const yardUrl = spotsYardUrl(seatIndex);

  return (
    <div className="spots-yard" data-state={busted ? 'bust' : nearBust ? 'near' : 'safe'}>
      {yardUrl ? (
        <img
          className="spots-yard__bg"
          src={yardUrl}
          alt=""
          aria-hidden
          onError={spotsYardImgOnError}
        />
      ) : null}
      <div hidden={Boolean(yardUrl)} className="spots-yard__bg spots-yard__bg--stub" />

      <div className="spots-yard__total">
        <span className="spots-yard__label">Yard</span>
        <b>
          {yardTotal}
          <small> / {SPOTS_YARD_SAFE_MAX}</small>
        </b>
      </div>

      <div className="spots-yard__dice">
        {yard.length === 0 ? (
          <span className="spots-yard__empty">ยังไม่มีลูกเต๋าฝัง</span>
        ) : (
          yard.map((v, i) => <Dice key={`${v}-${i}`} value={v} size="sm" aria-label={`${v}`} />)
        )}
        {nearBust ? <span className="spots-yard__warn">ใกล้บัส — รวมเกิน 7 จะบัส</span> : null}
      </div>

      <SpotsTreat count={treats} className="spots-yard__treats" />
    </div>
  );
}
