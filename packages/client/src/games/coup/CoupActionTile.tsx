import type { CoupActionKind, CoupRole } from 'shared';
import { coupClaimRoleForAction } from 'shared';
import { PlayerAvatar, PlayerNameplate } from '../../components/player-avatar';
import { usePlayerDecoration } from '../../components/game-kit';
import { cn } from '../../utils/cn';
import { coupRoleArtUrl } from './art';

const ROLE_EN: Record<CoupRole, string> = {
  duke: 'Duke',
  assassin: 'Assassin',
  captain: 'Captain',
  ambassador: 'Ambassador',
  contessa: 'Contessa',
  inquisitor: 'Inquisitor',
};

/** `badge` fills the picture slot of the actions that claim no character. */
const ACTION_COPY: Record<CoupActionKind, { title: string; effect: string; badge?: string }> = {
  income: { title: 'รายได้', effect: 'ทำได้เสมอ', badge: '+1' },
  foreign_aid: { title: 'ช่วยเหลือ', effect: 'Duke ขวางได้', badge: '+2' },
  coup: { title: 'รัฐประหาร', effect: 'ขวางไม่ได้', badge: '−7' },
  tax: { title: 'เก็บภาษี', effect: '+3 เหรียญ' },
  assassinate: { title: 'ลอบสังหาร', effect: 'จ่าย 3 เหรียญ' },
  steal: { title: 'ขโมย', effect: 'สูงสุด 2 เหรียญ' },
  exchange: { title: 'แลกเปลี่ยน', effect: 'สลับการ์ด' },
  examine: { title: 'ตรวจสอบ', effect: 'ดูการ์ด 1 ใบ' },
};

type ActionTileProps = {
  kind: CoupActionKind;
  inquisitor: boolean;
  /** Why the action cannot be used now; shown on the tile in place of its effect. */
  blockedReason: string | null;
  onPress: () => void;
};

/** One declare action: what it is, what it does, and the character it claims. */
export function CoupActionTile({ kind, inquisitor, blockedReason, onPress }: ActionTileProps) {
  const copy = ACTION_COPY[kind];
  const role = coupClaimRoleForAction(kind, inquisitor);
  return (
    <button
      type="button"
      className={cn('coup-tile', blockedReason != null && 'coup-tile--blocked')}
      aria-disabled={blockedReason != null}
      onClick={onPress}
    >
      {role ? (
        <img className="coup-tile__art" src={coupRoleArtUrl(role, 1)} alt="" draggable={false} />
      ) : (
        <span className="coup-tile__badge">{copy.badge}</span>
      )}
      <span className="coup-tile__text">
        <span className="coup-tile__title">{copy.title}</span>
        <span className="coup-tile__effect">{blockedReason ?? copy.effect}</span>
        {role ? <span className="coup-tile__role">อ้าง {ROLE_EN[role]}</span> : null}
      </span>
    </button>
  );
}

type TargetTileProps = {
  playerId: string;
  name: string;
  coins: number;
  cardCount: number;
  onPress: () => void;
};

/** A player who can be picked as the target of the chosen action. */
export function CoupTargetTile({ playerId, name, coins, cardCount, onPress }: TargetTileProps) {
  const deco = usePlayerDecoration(playerId);
  return (
    <button type="button" className="coup-tile coup-tile--target" onClick={onPress}>
      <PlayerAvatar playerId={playerId} name={name} size={40} decorative />
      <span className="coup-tile__text">
        <PlayerNameplate
          name={name}
          nameplateId={deco.nameplateId}
          titleId={deco.titleId}
          chipId={deco.chipId}
          surface="text"
          className="coup-tile__title"
        />
        <span className="coup-tile__effect">
          {coins} เหรียญ · {cardCount} ใบ
        </span>
      </span>
    </button>
  );
}
