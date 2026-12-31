import type { SplendorCardView, SplendorGems } from 'shared';
import { GameDialog } from '../../../components/game-kit';
import { Button } from '../../../components/ui';
import { SplendorCardFace } from './SplendorCardFace';
import {
  GEM_SHORT,
  SPLENDOR_GEMS,
  canAffordCard,
  costBreakdownText,
  planPayment,
} from '../splendorUtils';

type Props = {
  level: 1 | 2 | 3;
  card: SplendorCardView;
  gems: SplendorGems;
  gold: number;
  bonuses: SplendorGems;
  /** false = look only (not the viewer's turn). */
  canAct: boolean;
  /** Omit for a card the viewer has already reserved: it can only be bought. */
  onReserve?: () => void;
  canReserve?: boolean;
  onBuy: () => void;
  onClose: () => void;
};

export function SplendorCardModal({
  level,
  card,
  gems,
  gold,
  bonuses,
  canAct,
  canReserve = false,
  onBuy,
  onReserve,
  onClose,
}: Props) {
  const canBuy = canAffordCard(card, gems, gold, bonuses);
  const plan = planPayment(card, gems, gold, bonuses);
  const priced = SPLENDOR_GEMS.filter((g) => card.cost[g] > 0);
  const prestige = card.prestige > 0 ? ` · ${card.prestige} แต้ม` : '';

  return (
    <GameDialog
      open
      onClose={onClose}
      title={onReserve ? `การ์ดระดับ ${level}` : `การ์ดที่จองไว้ · ระดับ ${level}`}
      description={`โบนัส${GEM_SHORT[card.bonus]}${prestige}`}
      className="spl-card-dialog"
      actions={
        canAct ? (
          <>
            <Button variant="secondary" size="lg" onClick={onClose}>
              ยกเลิก
            </Button>
            {onReserve ? (
              <Button variant="secondary" size="lg" disabled={!canReserve} onClick={onReserve}>
                จอง
              </Button>
            ) : null}
            <Button size="lg" disabled={!canBuy} onClick={onBuy}>
              ซื้อ
            </Button>
          </>
        ) : (
          <Button variant="secondary" size="lg" onClick={onClose}>
            ปิด
          </Button>
        )
      }
    >
      <div className="spl-card-dialog__body">
        <SplendorCardFace card={card} size="dialog" />
        <div className="spl-card-dialog__pay">
          <h3 className="spl-card-dialog__heading">คุณต้องจ่าย</h3>
          <ul className="spl-pay" aria-hidden>
            {priced.map((g) => {
              const need = plan.effective[g];
              const paid = plan.fromGems[g];
              return (
                <li key={g} className="spl-pay__row" data-short={paid < need || undefined}>
                  <span className="spl-token" data-gem={g}>
                    {card.cost[g]}
                  </span>
                  <span className="spl-pay__what">
                    {need === 0 ? 'โบนัสครอบคลุม' : `โทเคน ${paid}/${need}`}
                    {need > 0 && need < card.cost[g] ? ` (โบนัส −${card.cost[g] - need})` : ''}
                  </span>
                </li>
              );
            })}
            {plan.goldNeeded > 0 ? (
              <li className="spl-pay__row" data-short={plan.goldNeeded > gold || undefined}>
                <span className="spl-token" data-gem="gold">
                  {plan.goldNeeded}
                </span>
                <span className="spl-pay__what">
                  ทองแทนส่วนที่ขาด {Math.min(gold, plan.goldNeeded)}/{plan.goldNeeded}
                </span>
              </li>
            ) : null}
          </ul>
          <p className="spl-card-dialog__verdict" data-ok={canBuy} role="status">
            <span className="sr-only">{costBreakdownText(card, gems, gold, bonuses)}. </span>
            {canBuy ? 'ซื้อได้' : 'อัญมณีไม่พอ'}
            {!canAct ? ' · ยังไม่ถึงตาคุณ' : ''}
          </p>
        </div>
      </div>
    </GameDialog>
  );
}
