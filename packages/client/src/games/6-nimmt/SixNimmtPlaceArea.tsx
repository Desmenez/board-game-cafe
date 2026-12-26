import { PlayerAvatar } from '../../components/player-avatar';
import { cn } from '../../utils/cn';
import { SIX_NIMMT_CARD_BACK } from './art';
import { SixNimmtCard } from './SixNimmtCard';

export type SixNimmtPlaceSlot = {
  playerId: string;
  name: string;
  placed: boolean;
  card: number | null;
  faceUp: boolean;
};

type Props = {
  slots: SixNimmtPlaceSlot[];
};

export function SixNimmtPlaceArea({ slots }: Props) {
  if (slots.length === 0) return null;

  return (
    <div className="sn-place-col" data-sn-place aria-live="polite" aria-label="การ์ดที่วางในตานี้">
      {slots.map((slot) => (
        <div
          key={slot.playerId}
          className={cn(
            'sn-place-slot',
            slot.placed ? 'sn-place-slot--filled' : 'sn-place-slot--waiting',
          )}
          data-sn-placed={slot.placed ? slot.playerId : undefined}
        >
          <div className="sn-place-slot__card">
            {slot.placed ? (
              slot.faceUp && slot.card != null ? (
                <SixNimmtCard value={slot.card} compact showBullBadge={false} />
              ) : (
                <img src={SIX_NIMMT_CARD_BACK} alt="" className="sn-place-slot__back" />
              )
            ) : (
              <span className="sn-place-slot__empty" aria-hidden />
            )}
          </div>
          <span className="sn-place-slot__who" title={slot.name}>
            <PlayerAvatar playerId={slot.playerId} name={slot.name} size={22} decorative />
            <span>{slot.name}</span>
          </span>
          {slot.placed ? null : <span className="sn-place-slot__wait">ยังไม่วาง</span>}
        </div>
      ))}
    </div>
  );
}
