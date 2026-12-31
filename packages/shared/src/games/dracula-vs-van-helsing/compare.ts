import {
  DVH_COLOR_LABEL_TH,
  dvhCardLabel,
  dvhColorRankIndex,
  dvhTrumpColor,
  type DvhCard,
  type DvhColorRanking,
  type DvhRole,
} from './types.js';

/**
 * Compare one district: Dracula's card vs Van Helsing's card.
 * Official rulebook order (not BGA's buggy skip of colour tie-break):
 * 1. Exactly one Trump colour → that card wins
 * 2. Both Trump → higher value
 * 3. Neither Trump → higher value; equal values → higher colour rank on the board
 */
export function compareDvhDistrictCards(
  draculaCard: DvhCard,
  vanHelsingCard: DvhCard,
  ranking: DvhColorRanking,
): { winner: DvhRole; reason: string } {
  const trump = dvhTrumpColor(ranking);
  const dTrump = draculaCard.color === trump;
  const vTrump = vanHelsingCard.color === trump;

  if (dTrump !== vTrump) {
    const winner: DvhRole = dTrump ? 'dracula' : 'van_helsing';
    const winCard = dTrump ? draculaCard : vanHelsingCard;
    return {
      winner,
      reason: `${dvhCardLabel(winCard)} เป็นทรัมป์ (${DVH_COLOR_LABEL_TH[trump]})`,
    };
  }

  if (dTrump && vTrump) {
    if (draculaCard.value !== vanHelsingCard.value) {
      const winner: DvhRole = draculaCard.value > vanHelsingCard.value ? 'dracula' : 'van_helsing';
      const winCard = winner === 'dracula' ? draculaCard : vanHelsingCard;
      return {
        winner,
        reason: `ทั้งคู่ทรัมป์ — ${dvhCardLabel(winCard)} สูงกว่า`,
      };
    }
    // Unique colour/value pairs — both trump + equal value is impossible in a real deck.
  }

  if (draculaCard.value !== vanHelsingCard.value) {
    const winner: DvhRole = draculaCard.value > vanHelsingCard.value ? 'dracula' : 'van_helsing';
    const winCard = winner === 'dracula' ? draculaCard : vanHelsingCard;
    return {
      winner,
      reason: `${dvhCardLabel(winCard)} ค่าสูงกว่า`,
    };
  }

  const dRank = dvhColorRankIndex(ranking, draculaCard.color);
  const vRank = dvhColorRankIndex(ranking, vanHelsingCard.color);
  const winner: DvhRole = dRank < vRank ? 'dracula' : 'van_helsing';
  const winCard = winner === 'dracula' ? draculaCard : vanHelsingCard;
  return {
    winner,
    reason: `ค่าเท่ากัน — สี${DVH_COLOR_LABEL_TH[winCard.color]} อันดับสูงกว่าบนกระดานสี`,
  };
}
