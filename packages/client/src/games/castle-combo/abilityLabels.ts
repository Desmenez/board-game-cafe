import {
  CASTLE_COMBO_SHIELD_LABEL_TH,
  type CastleComboAbility,
  type CastleComboGainEffect,
  type CastleComboLocation,
  type CastleComboShield,
} from 'shared';

function shieldTh(shield: CastleComboShield | undefined): string {
  if (!shield) return 'โล่';
  return CASTLE_COMBO_SHIELD_LABEL_TH[shield] ?? shield;
}

function bannerTh(banner: CastleComboLocation | undefined): string {
  if (banner === 'castle') return 'ปราสาท';
  if (banner === 'village') return 'หมู่บ้าน';
  return 'แบนเนอร์';
}

function resourceTh(resource: 'gold' | 'key' | undefined): string {
  return resource === 'key' ? 'กุญแจ' : 'ทอง';
}

function perPhrase(effect: {
  per?: string;
  shield?: CastleComboShield;
  banner?: CastleComboLocation;
  printedCost?: number;
  amount?: number;
  resource?: 'gold' | 'key';
  scope?: string;
}): string {
  const unit = resourceTh(effect.resource);
  const amount = effect.amount ?? 0;
  const neighbor = effect.scope === 'oneNeighborTableau' ? 'บนตารางเพื่อนบ้าน' : '';

  switch (effect.per) {
    case 'shield':
      return `+${amount} ${unit} ต่อโล่${shieldTh(effect.shield)}${neighbor ? ` ${neighbor}` : ''}`;
    case 'banner':
      return `+${amount} ${unit} ต่อแบนเนอร์${bannerTh(effect.banner)}${neighbor ? ` ${neighbor}` : ''}`;
    case 'differentShieldType':
      return `+${amount} ${unit} ต่อชนิดโล่ที่ต่างกัน${neighbor ? ` ${neighbor}` : ''}`;
    case 'missingShieldType':
      return `+${amount} ${unit} ต่อชนิดโล่ที่ขาด${neighbor ? ` ${neighbor}` : ''}`;
    case 'emptySpace':
      return `+${amount} ${unit} ต่อช่องว่างในตาราง`;
    case 'occupiedSpace':
      return `+${amount} ${unit} ต่อใบในตาราง`;
    case 'cardWithExactlyOneShield':
      return `+${amount} ${unit} ต่อใบที่มีโล่ใบเดียว`;
    case 'cardWithTwoShields':
      return `+${amount} ${unit} ต่อใบที่มีโล่สองอัน`;
    case 'cardWithDiscount':
      return `+${amount} ${unit} ต่อใบที่มีส่วนลด`;
    case 'cardWithPrintedCost':
      return `+${amount} ${unit} ต่อใบราคาพิมพ์ ${effect.printedCost ?? '?'}`;
    case 'cardWithPurse':
      return `+${amount} ${unit} ต่อใบที่มีกระเป๋า`;
    default:
      if (effect.scope === 'oneNeighborTableau') {
        return `+${amount} ${unit} (เพื่อนบ้าน)`;
      }
      return `+${amount} ${unit}`;
  }
}

function formatGainEffect(effect: CastleComboGainEffect): string {
  return perPhrase({
    ...effect,
    resource: effect.resource,
  });
}

/** Thai label for one ability option in a choice prompt — never raw enum/type strings. */
export function formatCastleComboAbilityOption(ability: CastleComboAbility): string {
  switch (ability.type) {
    case 'gain': {
      if (ability.effects && ability.effects.length > 0) {
        return ability.effects.map(formatGainEffect).join(' และ ');
      }
      return perPhrase({
        per: ability.per,
        shield: ability.shield as CastleComboShield | undefined,
        banner: ability.banner as CastleComboLocation | undefined,
        printedCost: ability.printedCost,
        amount: ability.amount,
        resource: ability.resource,
        scope: ability.scope,
      });
    }
    case 'placeGoldOnEachPurse':
      return `วาง +${ability.amount ?? 0} ทองบนทุกกระเป๋าในตารางคุณ`;
    case 'fillPursesToCapacity': {
      const max = typeof ability.maxPurses === 'number' ? ` (สูงสุด ${ability.maxPurses} ใบ)` : '';
      return `เติมกระเป๋าให้เต็มความจุ${max}`;
    }
    case 'discardFaceUpCastleCharacter':
      return 'ทิ้งใบหงาย 1 ใบจากแถวปราสาท ได้ทองเท่ากับราคาพิมพ์';
    case 'discardFaceUpVillageCharacter':
      return 'ทิ้งใบหงาย 1 ใบจากแถวหมู่บ้าน ได้ทองเท่ากับราคาพิมพ์';
    case 'opponentsGain':
      return `คู่แข่งทุกคนได้ +${ability.amount ?? 0} ${resourceTh(ability.resource)}`;
    case 'allPlayersGain':
      return `ผู้เล่นทุกคนได้ +${ability.amount ?? 0} ${resourceTh(ability.resource)}`;
    case 'choice':
      return 'เลือกความสามารถ';
    default:
      // Fallback for unexpected shapes — still avoid dumping raw English enums alone
      if (ability.resource && ability.amount != null) {
        return perPhrase({
          per: ability.per,
          shield: ability.shield as CastleComboShield | undefined,
          banner: ability.banner as CastleComboLocation | undefined,
          printedCost: ability.printedCost,
          amount: ability.amount,
          resource: ability.resource,
          scope: ability.scope,
        });
      }
      return 'ใช้ความสามารถนี้';
  }
}
