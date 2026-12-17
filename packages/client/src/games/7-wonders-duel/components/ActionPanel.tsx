import type { SwdCostBreakdown, SwdPlayerView, SwdWonderDef } from 'shared';
import { Button } from '../../../components/ui';
import { SwdCardFace } from './SwdCardFace';
import { swdWonderStubStyle } from '../art';

type Props = {
  view: SwdPlayerView;
  selectedSlot: number | null;
  selectedWonderId: string | null;
  onSelectWonder: (id: string | null) => void;
  onBuild: () => void;
  onDiscard: () => void;
  onWonder: () => void;
};

function CostLine({ label, cost }: { label: string; cost?: SwdCostBreakdown }) {
  if (!cost) return null;
  return (
    <p className="text-xs text-ink-2">
      {label}: {cost.chained ? 'ฟรี (chain)' : `${cost.total} เหรียญ`}
      {cost.tradeCost > 0 ? ` (ค้า ${cost.tradeCost}` : ''}
      {cost.coinCost > 0 ? `${cost.tradeCost > 0 ? ' + ' : ' ('}ค่าการ์ด ${cost.coinCost}` : ''}
      {cost.tradeCost > 0 || cost.coinCost > 0 ? ')' : ''}
      {cost.economyToOpponent > 0 ? ` · Economy → คู่แข่ง +${cost.economyToOpponent}` : ''}
    </p>
  );
}

export function ActionPanel({
  view,
  selectedSlot,
  selectedWonderId,
  onSelectWonder,
  onBuild,
  onDiscard,
  onWonder,
}: Props) {
  if (!view.canAct || view.phase !== 'playing') {
    return (
      <div className="card p-3 text-sm text-ink-2">
        {view.phase === 'game_over' ? 'เกมจบแล้ว' : 'รอคู่แข่ง...'}
        {view.lastEvent ? <p className="mt-1 text-xs opacity-70">{view.lastEvent}</p> : null}
      </div>
    );
  }

  const slot = view.structure.find((s) => s.slotIndex === selectedSlot);
  const buildCost = selectedSlot != null ? view.buildCosts[selectedSlot] : undefined;
  const wonderCost = selectedWonderId != null ? view.wonderCosts[selectedWonderId] : undefined;
  const myCoins = view.players.find((p) => p.id === view.myPlayerId)?.coins ?? 0;

  return (
    <div className="card space-y-3 p-3">
      <p className="text-sm font-medium">ตาของคุณ — เลือกการ์ดที่เปิดได้</p>
      {slot?.card ? (
        <div className="flex items-start gap-3">
          <SwdCardFace card={slot.card} />
          <div className="space-y-1">
            <p className="text-sm font-semibold">{slot.card.name}</p>
            <CostLine label="สร้างอาคาร" cost={buildCost} />
            <p className="text-xs text-ink-2">ทิ้งได้ {view.discardValue} เหรียญ</p>
          </div>
        </div>
      ) : (
        <p className="text-xs text-ink-2">แตะการ์ดบนโครงสร้างเพื่อเลือก</p>
      )}

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          disabled={
            selectedSlot == null ||
            (buildCost != null && buildCost.total > myCoins && !buildCost.chained)
          }
          onClick={onBuild}
        >
          สร้างอาคาร
        </Button>
        <Button
          type="button"
          variant="secondary"
          disabled={selectedSlot == null}
          onClick={onDiscard}
        >
          ทิ้งเอาเหรียญ
        </Button>
      </div>

      <div className="space-y-2 border-t border-white/10 pt-2">
        <p className="text-xs text-ink-2">หรือใช้การ์ดสร้าง Wonder</p>
        <div className="flex flex-wrap gap-1">
          {view.myUnbuiltWonders.map((w: SwdWonderDef) => {
            const stub = swdWonderStubStyle(w.id);
            const selected = selectedWonderId === w.id;
            return (
              <button
                key={w.id}
                type="button"
                className={`rounded px-2 py-1 text-[0.65rem] text-white ${selected ? 'ring-2 ring-[var(--color-pear)]' : ''}`}
                style={{ background: stub.background }}
                onClick={() => onSelectWonder(selected ? null : w.id)}
              >
                {w.name}
              </button>
            );
          })}
        </div>
        <CostLine label="Wonder" cost={wonderCost} />
        <Button
          type="button"
          disabled={
            selectedSlot == null ||
            !selectedWonderId ||
            (wonderCost != null && wonderCost.total > myCoins)
          }
          onClick={onWonder}
        >
          สร้าง Wonder
        </Button>
      </div>
    </div>
  );
}
