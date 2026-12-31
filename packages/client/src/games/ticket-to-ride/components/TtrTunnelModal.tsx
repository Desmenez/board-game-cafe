import type {
  TtrCardColor,
  TtrClaimOption,
  TtrMapDefinition,
  TtrPendingTunnel,
  TtrTrainColor,
} from 'shared';
import { ttrCityName } from 'shared';
import { GameDialog } from '../../../components/game-kit';
import { Button } from '../../../components/ui';
import { imageMap } from '../../../imageMap';
import { ttrDistinctOptions, ttrOptionLabel } from '../ttrClaim';
import { TTR_TRAIN_COLOR_LABEL } from '../ttrLabels';

type Props = {
  map: TtrMapDefinition;
  tunnel: TtrPendingTunnel;
  /** Seat that may accept/refuse (the player who attempted the claim). */
  myId: string;
  playerNameById: Record<string, string>;
  onAccept: (option: TtrClaimOption | null) => void;
  onRefuse: () => void;
};

function paidSummary(tunnel: TtrPendingTunnel): string {
  const parts = [`${TTR_TRAIN_COLOR_LABEL[tunnel.color]} ×${tunnel.colorCards}`];
  if (tunnel.locomotivesUsed > 0) {
    parts.push(`${TTR_TRAIN_COLOR_LABEL.locomotive} ×${tunnel.locomotivesUsed}`);
  }
  return parts.join(' + ');
}

function isTunnelMatch(
  revealed: TtrTrainColor,
  paidColor: TtrCardColor,
  colorCardsInAttempt: number,
): boolean {
  if (colorCardsInAttempt === 0) return revealed === 'locomotive';
  return revealed === paidColor || revealed === 'locomotive';
}

/** Europe tunnels: three cards are revealed and matching colours raise the price. */
export function TtrTunnelModal({ map, tunnel, myId, playerNameById, onAccept, onRefuse }: Props) {
  const route = map.routes.find((r) => r.id === tunnel.routeId);
  const title = route ? `${ttrCityName(map, route.a)} – ${ttrCityName(map, route.b)}` : 'อุโมงค์';
  const needsExtra = tunnel.extraRequired > 0;
  const canPay = tunnel.extraOptions.length > 0;
  const isActor = tunnel.playerId === myId;
  const actorName = playerNameById[tunnel.playerId] ?? tunnel.playerId;

  return (
    <GameDialog
      open
      onClose={() => undefined}
      dismissible={false}
      className="ttr-tunnel"
      title={`อุโมงค์ · ${title}`}
      description={isActor ? 'เปิดการ์ด 3 ใบ — สีที่ตรงต้องจ่ายเพิ่ม' : `รอ ${actorName} ตอบรับ`}
      actions={
        isActor ? (
          <>
            <Button type="button" variant="ghost" onClick={onRefuse}>
              ไม่ลง — จบตา
            </Button>
            {!needsExtra ? (
              <Button type="button" onClick={() => onAccept(null)}>
                ลงอุโมงค์
              </Button>
            ) : null}
          </>
        ) : undefined
      }
    >
      <p className="ttr-tunnel__status" data-tone={needsExtra ? 'warn' : 'ok'}>
        {needsExtra
          ? `ตรงสี ${tunnel.extraRequired} ใบ · ต้องจ่ายเพิ่ม ${tunnel.extraRequired} ใบ`
          : 'ไม่ตรงสี · ลงอุโมงค์ได้เลย'}
      </p>

      <ul className="ttr-tunnel__reveal" aria-label="การ์ดที่เปิดจากกอง">
        {tunnel.revealed.map((color, i) => {
          const matched = isTunnelMatch(color, tunnel.color, tunnel.colorCards);
          return (
            <li key={`${color}-${i}`} className="ttr-tunnel__card" data-match={matched}>
              <img
                src={imageMap.ticketToRide.trainCards[color]}
                alt={TTR_TRAIN_COLOR_LABEL[color]}
              />
              {matched ? <span className="ttr-tunnel__badge">ตรง</span> : null}
            </li>
          );
        })}
      </ul>

      <dl className="ttr-tunnel__ledger">
        <div>
          <dt>จ่ายไปแล้ว</dt>
          <dd>{paidSummary(tunnel)}</dd>
        </div>
        {needsExtra ? (
          <div data-extra>
            <dt>ต้องจ่ายเพิ่ม</dt>
            <dd>{tunnel.extraRequired} ใบ</dd>
          </div>
        ) : null}
      </dl>

      {isActor && needsExtra ? (
        canPay ? (
          <div className="ttr-pay-options" aria-label="เลือกวิธีจ่ายเพิ่ม">
            {ttrDistinctOptions(tunnel.extraOptions).map((option) => (
              <button
                key={`${option.color}-${option.locomotives}`}
                type="button"
                className="ttr-pay-option"
                onClick={() => onAccept(option)}
              >
                <img
                  src={
                    imageMap.ticketToRide.trainCards[
                      option.colorCards > 0 ? option.color : 'locomotive'
                    ]
                  }
                  alt=""
                />
                <span>จ่ายเพิ่ม {ttrOptionLabel(option)}</span>
              </button>
            ))}
          </div>
        ) : (
          <p className="ttr-tunnel__status" data-tone="warn">
            การ์ดบนมือไม่พอจ่ายเพิ่ม — ต้องยกเลิก
          </p>
        )
      ) : null}
    </GameDialog>
  );
}
