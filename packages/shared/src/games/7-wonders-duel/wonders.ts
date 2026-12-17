import type { SwdWonderDef } from './types.js';

/** All 12 base-game wonders. */
export const SWD_WONDERS: readonly SwdWonderDef[] = [
  {
    id: 'the-appian-way',
    name: 'The Appian Way',
    artKey: 'wonders/the-appian-way',
    resourceCost: { stone: 2, clay: 2, papyrus: 1 },
    vp: 3,
    shields: 0,
    effects: [
      { kind: 'coins', amount: 3 },
      { kind: 'opponent_loses_coins', amount: 3 },
      { kind: 'extra_turn' },
    ],
  },
  {
    id: 'circus-maximus',
    name: 'Circus Maximus',
    artKey: 'wonders/circus-maximus',
    resourceCost: { stone: 2, wood: 1, glass: 1 },
    vp: 3,
    shields: 1,
    effects: [{ kind: 'destroy_color', color: 'grey' }],
  },
  {
    id: 'the-colossus',
    name: 'The Colossus',
    artKey: 'wonders/the-colossus',
    resourceCost: { clay: 3, glass: 1 },
    vp: 3,
    shields: 2,
    effects: [],
  },
  {
    id: 'the-great-library',
    name: 'The Great Library',
    artKey: 'wonders/the-great-library',
    resourceCost: { wood: 3, papyrus: 1, glass: 1 },
    vp: 4,
    shields: 0,
    effects: [{ kind: 'great_library' }],
  },
  {
    id: 'the-great-lighthouse',
    name: 'The Great Lighthouse',
    artKey: 'wonders/the-great-lighthouse',
    resourceCost: { wood: 1, stone: 1, papyrus: 2 },
    vp: 4,
    shields: 0,
    effects: [{ kind: 'produce_one_of', resources: ['wood', 'stone', 'clay'] }],
  },
  {
    id: 'the-hanging-gardens',
    name: 'The Hanging Gardens',
    artKey: 'wonders/the-hanging-gardens',
    resourceCost: { wood: 2, papyrus: 1, glass: 1 },
    vp: 3,
    shields: 0,
    effects: [
      { kind: 'coins', amount: 6 },
      { kind: 'extra_turn' },
    ],
  },
  {
    id: 'the-mausoleum',
    name: 'The Mausoleum',
    artKey: 'wonders/the-mausoleum',
    resourceCost: { clay: 2, glass: 2, papyrus: 1 },
    vp: 2,
    shields: 0,
    effects: [{ kind: 'mausoleum' }],
  },
  {
    id: 'piraeus',
    name: 'Piraeus',
    artKey: 'wonders/piraeus',
    resourceCost: { wood: 2, stone: 1, clay: 1 },
    vp: 2,
    shields: 0,
    effects: [
      { kind: 'produce_one_of', resources: ['glass', 'papyrus'] },
      { kind: 'extra_turn' },
    ],
  },
  {
    id: 'the-pyramids',
    name: 'The Pyramids',
    artKey: 'wonders/the-pyramids',
    resourceCost: { stone: 3, papyrus: 1 },
    vp: 9,
    shields: 0,
    effects: [],
  },
  {
    id: 'the-sphinx',
    name: 'The Sphinx',
    artKey: 'wonders/the-sphinx',
    resourceCost: { stone: 1, clay: 1, glass: 2 },
    vp: 6,
    shields: 0,
    effects: [{ kind: 'extra_turn' }],
  },
  {
    id: 'the-statue-of-zeus',
    name: 'The Statue of Zeus',
    artKey: 'wonders/the-statue-of-zeus',
    resourceCost: { wood: 1, stone: 1, clay: 1, papyrus: 2 },
    vp: 3,
    shields: 1,
    effects: [{ kind: 'destroy_color', color: 'brown' }],
  },
  {
    id: 'the-temple-of-artemis',
    name: 'The Temple of Artemis',
    artKey: 'wonders/the-temple-of-artemis',
    resourceCost: { wood: 1, stone: 1, glass: 1, papyrus: 1 },
    vp: 0,
    shields: 0,
    effects: [
      { kind: 'coins', amount: 12 },
      { kind: 'extra_turn' },
    ],
  },
] as const;

const BY_ID = new Map(SWD_WONDERS.map((w) => [w.id, w]));

export function getSwdWonder(id: string): SwdWonderDef {
  const wonder = BY_ID.get(id);
  if (!wonder) throw new Error(`Unknown 7WD wonder: ${id}`);
  return wonder;
}
