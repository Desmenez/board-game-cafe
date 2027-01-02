import { CRYPT_TREASURE_TYPES, type CryptTreasureType } from './deck.js';
import type {
  CryptCollectorSides,
  CryptOwnedTreasure,
  CryptPlayer,
  CryptScoreBreakdown,
  CryptState,
} from './types.js';

function treasuresOf(player: CryptPlayer, type: CryptTreasureType): CryptOwnedTreasure[] {
  return player.treasures.filter((t) => t.type === type);
}

function sumValues(cards: CryptOwnedTreasure[]): number {
  return cards.reduce((s, c) => s + c.value, 0);
}

function jewelryABonus(cards: CryptOwnedTreasure[]): number {
  if (cards.length < 2) return 0;
  return Math.max(...cards.map((c) => c.value));
}

function potteryABonus(count: number): number {
  if (count >= 4) return 9;
  if (count === 3) return 5;
  if (count === 2) return 2;
  return 0;
}

function tapestryBBonus(playersWithAtLeast2: number): number {
  if (playersWithAtLeast2 <= 0) return 0;
  if (playersWithAtLeast2 === 1) return 6;
  if (playersWithAtLeast2 === 2) return 4;
  if (playersWithAtLeast2 === 3) return 2;
  return 0;
}

export function cryptAvailableDieCount(state: CryptState, playerId: string): number {
  return Object.values(state.dice).filter(
    (d) => d.ownerId === playerId && d.location === 'available',
  ).length;
}

export function cryptComputeScores(state: CryptState): CryptScoreBreakdown[] {
  const sides = state.collectorSides;
  const players = state.playerOrder.map((id) => state.players[id]!).filter(Boolean);

  const tapestryTotals = new Map<string, number>();
  for (const p of players) {
    tapestryTotals.set(p.id, sumValues(treasuresOf(p, 'tapestry')));
  }
  const maxTapestry = Math.max(0, ...tapestryTotals.values());
  const tapestryLeaders =
    maxTapestry > 0
      ? players.filter((p) => (tapestryTotals.get(p.id) ?? 0) === maxTapestry).map((p) => p.id)
      : [];

  const tapestryBEligible = players.filter((p) => treasuresOf(p, 'tapestry').length >= 2).length;
  const tapestryBPoints = tapestryBBonus(tapestryBEligible);

  return players.map((p) => {
    const details: string[] = [];
    let treasurePoints = 0;
    for (const type of CRYPT_TREASURE_TYPES) {
      const cards = treasuresOf(p, type);
      const v = sumValues(cards);
      treasurePoints += v;
      if (cards.length > 0) details.push(`${type} ${cards.length} ใบ = ${v}`);
    }

    let collectorBonus = 0;

    // Idol B
    if (sides.idol === 'B' && p.idolBBonus != null) {
      collectorBonus += p.idolBBonus;
      details.push(`Idol B +${p.idolBBonus}`);
    }

    // Jewelry
    const jewelry = treasuresOf(p, 'jewelry');
    if (sides.jewelry === 'A') {
      const b = jewelryABonus(jewelry);
      if (b > 0) {
        collectorBonus += b;
        details.push(`Jewelry A +${b}`);
      }
    } else if (jewelry.length > 0) {
      collectorBonus += jewelry.length;
      details.push(`Jewelry B +${jewelry.length}`);
    }

    // Manuscript A
    const manuscripts = treasuresOf(p, 'manuscript');
    if (sides.manuscript === 'A' && manuscripts.length >= 3) {
      const base = sumValues(manuscripts);
      const boosted = manuscripts.length * 4;
      const delta = boosted - base;
      collectorBonus += delta;
      details.push(`Manuscript A +${delta}`);
    }

    // Pottery A
    if (sides.pottery === 'A') {
      const b = potteryABonus(treasuresOf(p, 'pottery').length);
      if (b > 0) {
        collectorBonus += b;
        details.push(`Pottery A +${b}`);
      }
    }

    // Remains B
    if (sides.remains === 'B' && treasuresOf(p, 'remains').length >= 4) {
      collectorBonus += 12;
      details.push('Remains B +12');
    }

    // Tapestry A
    if (sides.tapestry === 'A' && tapestryLeaders.includes(p.id)) {
      collectorBonus += 5;
      details.push('Tapestry A +5');
    }

    // Tapestry B
    if (sides.tapestry === 'B' && treasuresOf(p, 'tapestry').length >= 2 && tapestryBPoints > 0) {
      collectorBonus += tapestryBPoints;
      details.push(`Tapestry B +${tapestryBPoints}`);
    }

    const dieBonus = cryptAvailableDieCount(state, p.id);
    if (dieBonus > 0) details.push(`เต๋าเหลือ +${dieBonus}`);

    return {
      playerId: p.id,
      treasurePoints,
      collectorBonus,
      dieBonus,
      total: treasurePoints + collectorBonus + dieBonus,
      details,
    };
  });
}

export function cryptCollectorLabel(type: CryptTreasureType, sides: CryptCollectorSides): string {
  return `${type} ${sides[type]}`;
}
