import {
  SABOTEUR_BASE_PATH_IDS,
  SABOTEUR_PATH_GEOMETRY,
  SABOTEUR_S2_PATH_DECK_IDS,
  type SaboteurPathGeometry,
} from './catalog.js';
import {
  baseRoleCounts,
  type SaboteurCardInstance,
  type SaboteurEdition,
  type SaboteurRole,
  type SaboteurTool,
} from './types.js';

let nextSeq = 1;

export function resetSaboteurCardSeq(n = 1): void {
  nextSeq = n;
}

function inst(
  artId: string,
  partial: Omit<SaboteurCardInstance, 'id' | 'artId'> & { id?: string },
): SaboteurCardInstance {
  const id = partial.id ?? `${artId}#${nextSeq++}`;
  return { id, artId, ...partial };
}

function many(
  artId: string,
  count: number,
  partial: Omit<SaboteurCardInstance, 'id' | 'artId'>,
): SaboteurCardInstance[] {
  return Array.from({ length: count }, () => inst(artId, partial));
}

export function shuffleInPlace<T>(arr: T[], random: () => number = Math.random): T[] {
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [arr[i], arr[j]] = [arr[j]!, arr[i]!];
  }
  return arr;
}

export function createBaseActionCards(): SaboteurCardInstance[] {
  const cards: SaboteurCardInstance[] = [];
  const broken = (artId: string, tool: SaboteurTool, n: number) => {
    cards.push(
      ...many(artId, n, {
        kind: 'action',
        actionType: 'broken_tool',
        tools: [tool],
        edition: 'base',
      }),
    );
  };
  // 3 each broken — art ids from asset map (duplicates use same art)
  broken('card-007', 'pickaxe', 3);
  broken('card-002', 'lantern', 3);
  broken('card-010', 'minecart', 2);
  broken('card-018', 'minecart', 1);

  const repair = (artId: string, tool: SaboteurTool, n: number) => {
    cards.push(
      ...many(artId, n, {
        kind: 'action',
        actionType: 'repair',
        tools: [tool],
        edition: 'base',
      }),
    );
  };
  repair('card-014', 'pickaxe', 2);
  repair('card-005', 'lantern', 2);
  repair('card-116', 'minecart', 2);

  cards.push(
    inst('card-004', {
      kind: 'action',
      actionType: 'dual_repair',
      tools: ['pickaxe', 'lantern'],
      edition: 'base',
    }),
    inst('card-003', {
      kind: 'action',
      actionType: 'dual_repair',
      tools: ['pickaxe', 'minecart'],
      edition: 'base',
    }),
    inst('card-008', {
      kind: 'action',
      actionType: 'dual_repair',
      tools: ['lantern', 'minecart'],
      edition: 'base',
    }),
  );

  cards.push(...many('card-013', 3, { kind: 'action', actionType: 'rockfall', edition: 'base' }));
  cards.push(...many('card-011', 6, { kind: 'action', actionType: 'map', edition: 'base' }));
  return cards;
}

export function createS2ActionCards(): SaboteurCardInstance[] {
  return [
    ...many('card-101', 4, { kind: 'action', actionType: 'theft', edition: 's2' }),
    ...many('card-096', 3, { kind: 'action', actionType: 'hands_off', edition: 's2' }),
    ...many('card-107', 3, { kind: 'action', actionType: 'trapped', edition: 's2' }),
    ...many('card-100', 4, { kind: 'action', actionType: 'freedom', edition: 's2' }),
    ...many('card-105', 2, { kind: 'action', actionType: 'inspection', edition: 's2' }),
    ...many('card-104', 2, { kind: 'action', actionType: 'change_hats', edition: 's2' }),
    ...many('card-097', 2, { kind: 'action', actionType: 'swap_hands', edition: 's2' }),
    inst('card-102', { kind: 'action', actionType: 'rockfall', edition: 's2' }),
  ];
}

export function createPathCards(artIds: readonly string[]): SaboteurCardInstance[] {
  return artIds.map((artId) =>
    inst(artId, {
      kind: 'path',
      edition: artId.startsWith('card-0') && Number(artId.slice(5)) < 74 ? 'base' : 's2',
    }),
  );
}

export function createDrawDeck(edition: SaboteurEdition): SaboteurCardInstance[] {
  const paths = createPathCards(SABOTEUR_BASE_PATH_IDS);
  const actions = createBaseActionCards();
  if (edition === 'base') {
    return shuffleInPlace([...paths, ...actions]);
  }
  const s2Paths = createPathCards(SABOTEUR_S2_PATH_DECK_IDS);
  const s2Actions = createS2ActionCards();
  return shuffleInPlace([...paths, ...actions, ...s2Paths, ...s2Actions]);
}

export function createGoalCards(): SaboteurCardInstance[] {
  return shuffleInPlace([
    inst('card-012', { kind: 'goal', goalType: 'gold', edition: 'base' }),
    inst('card-006', { kind: 'goal', goalType: 'stone', edition: 'base' }),
    inst('card-009', { kind: 'goal', goalType: 'stone', edition: 'base' }),
  ]);
}

export function createStartCard(): SaboteurCardInstance {
  return inst('card-001', { kind: 'start', edition: 'base' });
}

export function createBaseGoldDeck(): SaboteurCardInstance[] {
  return shuffleInPlace([
    ...many('card-023', 16, { kind: 'gold', goldValue: 1, edition: 'base' }),
    ...many('card-031', 8, { kind: 'gold', goldValue: 2, edition: 'base' }),
    ...many('card-024', 4, { kind: 'gold', goldValue: 3, edition: 'base' }),
  ]);
}

export function createBaseRoles(playerCount: number): {
  dealt: SaboteurRole[];
  unused: SaboteurRole[];
} {
  const { saboteurs, miners } = baseRoleCounts(playerCount);
  const pool: SaboteurRole[] = [
    ...Array.from({ length: saboteurs }, () => 'saboteur' as const),
    ...Array.from({ length: miners }, () => 'miner' as const),
  ];
  shuffleInPlace(pool);
  const dealt = pool.slice(0, playerCount);
  const unused = pool.slice(playerCount);
  return { dealt, unused };
}

/** All 15 Saboteur 2 roles */
export function createS2Roles(playerCount: number): {
  dealt: SaboteurRole[];
  unused: SaboteurRole[];
} {
  const pool: SaboteurRole[] = [
    'blue_miner',
    'blue_miner',
    'blue_miner',
    'blue_miner',
    'green_miner',
    'green_miner',
    'green_miner',
    'green_miner',
    'boss',
    'profiteer',
    'geologist',
    'geologist',
    'saboteur',
    'saboteur',
    'saboteur',
  ];
  shuffleInPlace(pool);
  return { dealt: pool.slice(0, playerCount), unused: pool.slice(playerCount) };
}

export function pathGeometryOrThrow(artId: string): SaboteurPathGeometry {
  const geo = SABOTEUR_PATH_GEOMETRY[artId];
  if (!geo) throw new Error(`No geometry for ${artId}`);
  return geo;
}
