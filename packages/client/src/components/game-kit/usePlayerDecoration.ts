import { getNameplateDef, normalizeNameplateId } from 'shared';
import { nameplateFrameProps, usePlayerAvatar } from '../player-avatar';

export type PlayerDecorationOverrides = {
  equippedNameplateId?: string | null;
  equippedTitleId?: string | null;
  equippedIconId?: string | null;
  equippedChipId?: string | null;
};

/**
 * A player's equipped decorations (nameplate, title, medal, name chip), read from the
 * room roster. Every seat-like surface in a game should render these, not a bare name.
 */
export function usePlayerDecoration(playerId: string, overrides?: PlayerDecorationOverrides) {
  const roomSeat = usePlayerAvatar(playerId);
  const nameplateId = overrides?.equippedNameplateId ?? roomSeat?.equippedNameplateId;
  const frame = nameplateFrameProps(nameplateId);
  return {
    nameplateId,
    titleId: overrides?.equippedTitleId ?? roomSeat?.equippedTitleId,
    iconId: overrides?.equippedIconId ?? roomSeat?.equippedIconId,
    chipId: overrides?.equippedChipId ?? roomSeat?.equippedChipId,
    /** Class + style that paint the nameplate on a seat surface. */
    frame,
    /** True when the nameplate paints a background (art, video or a themed fill). */
    framed: frame.hasArt || getNameplateDef(normalizeNameplateId(nameplateId)).theme !== 'default',
  };
}
