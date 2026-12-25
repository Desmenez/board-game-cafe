export type GcPct = { left: number; top: number };

export type GoodCrittersBoardLayout = {
  centerLoot: GcPct;
  centerLootWidth: number;
  pile: GcPct;
  pileSize: number;
  bossRing: GcPct;
  bossRingSize: number;
  seatRingRadius: number;
  seatStandeeSize: number;
  threatSize: number;
  assignedLootWidth: number;
};

export const DEFAULT_GOODCRITTERS_LAYOUT: GoodCrittersBoardLayout = {
  centerLoot: { left: 50, top: 42 },
  centerLootWidth: 56,
  pile: { left: 12, top: 18 },
  pileSize: 10,
  bossRing: { left: 50, top: 18 },
  bossRingSize: 12,
  seatRingRadius: 38,
  seatStandeeSize: 11,
  threatSize: 7,
  assignedLootWidth: 18,
};
