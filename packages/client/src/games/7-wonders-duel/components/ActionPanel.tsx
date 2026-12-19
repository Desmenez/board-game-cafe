import { type SwdCostBreakdown, type SwdPlayerView, type SwdWonderDef } from 'shared';
import { Button } from '../../../components/ui';
import { cn } from '../../../utils/cn';
import {
  cardPreviewCaption,
  resourcesFromTrade,
  swdWonderCostLine,
  swdWonderMetaLine,
} from '../labels';
import { SwdArtPreview } from './SwdArtPreview';
import { SwdCardFace } from './SwdCardFace';
import { SwdCardHoverCaption } from './SwdCardHoverCaption';
import { SwdResourceChips } from './SwdResourceChips';
import { SwdWonderFace } from './SwdWonderFace';

type Props = {
  view: SwdPlayerView;
  selectedSlot: number | null;
  selectedWonderId: string | null;
  onSelectWonder: (id: string | null) => void;
  onBuild: () => void;
  onDiscard: () => void;
  onWonder: () => void;
  /** Slim banner under the pyramid for the 3-column desktop layout. */
  compact?: boolean;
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
  compact,
}: Props) {
  if (!view.canAct || view.phase !== 'playing') {
    return (
      <div className={cn('card p-2.5 text-sm text-ink-2', compact && 'py-2')}>
        {view.phase === 'game_over' ? 'เกมจบแล้ว' : 'รอคู่แข่ง...'}
        {view.lastEvent ? <p className="mt-1 text-xs opacity-70">{view.lastEvent}</p> : null}
      </div>
    );
  }

  const slot = view.structure.find((s) => s.slotIndex === selectedSlot);
  const buildCost = selectedSlot != null ? view.buildCosts[selectedSlot] : undefined;
  const wonderCost = selectedWonderId != null ? view.wonderCosts[selectedWonderId] : undefined;
  const me = view.players.find((p) => p.id === view.myPlayerId);
  const myCoins = me?.coins ?? 0;
  const selectedWonder = view.myUnbuiltWonders.find((w) => w.id === selectedWonderId);

  if (compact) {
    return (
      <div className="card space-y-1.5 overflow-visible p-2 sm:space-y-2 sm:p-2.5">
        <div className="flex flex-wrap items-start gap-2">
          {slot?.card ? (
            <SwdArtPreview
              preview={<SwdCardFace card={slot.card} size="preview" />}
              caption={<SwdCardHoverCaption card={slot.card} />}
            >
              <SwdCardFace card={slot.card} size="sm" className="!h-[4.25rem] !w-[2.85rem]" />
            </SwdArtPreview>
          ) : null}
          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-sm font-medium">
              {slot?.card ? slot.card.name : 'เลือกการ์ดที่เปิดได้บนโครงสร้าง'}
            </p>
            {slot?.card ? <CostLine label="สร้างอาคาร" cost={buildCost} /> : null}
            <p className="text-[0.7rem] text-ink-2">ทิ้งได้ {view.discardValue} เหรียญ</p>
            {selectedWonder ? (
              <div className="space-y-1">
                <p className="text-[0.7rem] text-amber-100/90">
                  Wonder: {selectedWonder.name}
                  {wonderCost ? ` · ${wonderCost.total} เหรียญ` : ''}
                </p>
                <SwdResourceChips resources={selectedWonder.resourceCost} />
                {wonderCost ? (
                  wonderCost.total === 0 ? (
                    <p className="text-[0.65rem] text-ink-2">มีทรัพยากรครบ สร้างได้ฟรี</p>
                  ) : (
                    <div className="space-y-1">
                      <p className="text-[0.65rem] text-ink-2">ยังขาด ต้องซื้อ</p>
                      <SwdResourceChips
                        resources={resourcesFromTrade(wonderCost.tradeByResource)}
                      />
                    </div>
                  )
                ) : null}
              </div>
            ) : (
              <p className="text-[0.65rem] text-ink-3">
                แตะ Wonder ของคุณเพื่อสร้าง · โฮเวอร์การ์ดเพื่อดูรายละเอียด
              </p>
            )}
          </div>
        </div>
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
          <Button
            type="button"
            variant="secondary"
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

  return (
    <div className="card space-y-3 overflow-visible p-3">
      <p className="text-sm font-medium">ตาของคุณ — เลือกการ์ดที่เปิดได้</p>
      {slot?.card ? (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
          <SwdArtPreview
            preview={<SwdCardFace card={slot.card} size="preview" />}
            caption={<SwdCardHoverCaption card={slot.card} />}
          >
            <SwdCardFace card={slot.card} size="lg" />
          </SwdArtPreview>
          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-sm font-semibold">{slot.card.name}</p>
            <p className="text-[0.7rem] leading-snug text-ink-2">{cardPreviewCaption(slot.card)}</p>
            <CostLine label="สร้างอาคาร" cost={buildCost} />
            <p className="text-xs text-ink-2">ทิ้งได้ {view.discardValue} เหรียญ</p>
          </div>
        </div>
      ) : (
        <p className="text-xs text-ink-2">
          แตะการ์ดบนโครงสร้างเพื่อเลือก · โฮเวอร์/กดค้างเพื่อดูรายละเอียด
        </p>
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
        <div className="grid grid-cols-2 gap-2">
          {view.myUnbuiltWonders.map((w) => {
            const selected = selectedWonderId === w.id;
            const meta = swdWonderMetaLine(w);
            const cost = swdWonderCostLine(w);
            return (
              <div key={w.id} className="min-w-0">
                <SwdArtPreview
                  preview={<SwdWonderFace wonder={w} size="preview" className="!w-full" />}
                  caption={<WonderPreviewCaption wonder={w} meta={meta} cost={cost} />}
                >
                  <SwdWonderFace
                    wonder={w}
                    size="md"
                    className="!w-full"
                    selected={selected}
                    imageWidth={180}
                    onClick={() => onSelectWonder(selected ? null : w.id)}
                  />
                </SwdArtPreview>
                {meta ? <p className="mt-1 truncate text-[0.65rem] text-ink-2">{meta}</p> : null}
                <SwdResourceChips className="mt-1" resources={w.resourceCost} />
              </div>
            );
          })}
        </div>
        {selectedWonder ? (
          <div className="space-y-1.5 rounded-md border border-white/10 bg-black/15 p-2">
            <p className="text-xs font-medium">{selectedWonder.name}</p>
            <div className="space-y-1">
              <p className="text-[0.65rem] text-ink-2">ต้องใช้</p>
              <SwdResourceChips resources={selectedWonder.resourceCost} />
            </div>
            {wonderCost ? (
              wonderCost.total === 0 ? (
                <p className="text-xs text-ink-2">มีทรัพยากรครบ สร้างได้ฟรี</p>
              ) : (
                <div className="space-y-1">
                  <p className="text-[0.65rem] text-ink-2">ยังขาด ต้องซื้อ</p>
                  <SwdResourceChips resources={resourcesFromTrade(wonderCost.tradeByResource)} />
                </div>
              )
            ) : null}
          </div>
        ) : null}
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

function WonderPreviewCaption({
  wonder,
  meta,
  cost,
}: {
  wonder: SwdWonderDef;
  meta: string;
  cost: string;
}) {
  return (
    <div className="space-y-1">
      <p className="font-medium text-white">{wonder.name}</p>
      {meta ? <p>{meta}</p> : null}
      {cost ? <p>ต้องใช้ {cost}</p> : null}
    </div>
  );
}
