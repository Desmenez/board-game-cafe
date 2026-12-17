import type { SpotsTrickDef } from './types.js';

/**
 * All 22 Spots trick tiles.
 * v1 playable set = `starter: true` (Howl, Roll Over, Walk, Run, Fetch, Beg).
 * Other tiles are data-only (`unimplemented` steps) for future variety packs.
 */
export const SPOTS_TRICKS: readonly SpotsTrickDef[] = [
  // —— Starter (always in play for v1) ——
  {
    id: 'howl',
    color: 'red',
    name: 'Howl',
    starter: true,
    steps: [
      {
        kind: 'howl-draw',
        text: 'If you have fewer than 6 dogs, draw the top dog into your pack.',
      },
      { kind: 'roll', text: 'Roll 1 die.', count: 1 },
    ],
  },
  {
    id: 'roll-over',
    color: 'red',
    name: 'Roll Over',
    starter: true,
    steps: [
      {
        kind: 'roll-over',
        text: 'Reroll all dice buried in your yard, then place each on dogs or bury again.',
      },
      { kind: 'may-roll', text: 'You may roll 1 die.', count: 1 },
    ],
  },
  {
    id: 'walk',
    color: 'yellow',
    name: 'Walk',
    starter: true,
    steps: [
      { kind: 'roll', text: 'Roll 2 dice.', count: 2 },
      { kind: 'may-roll', text: 'You may roll 1 die.', count: 1 },
    ],
  },
  {
    id: 'run',
    color: 'purple',
    name: 'Run',
    starter: true,
    steps: [
      { kind: 'roll', text: 'Roll 3 dice.', count: 3 },
      {
        kind: 'may-repeat-roll',
        text: 'You may roll 1 die. Repeat this step any number of times until you stop or bust.',
        count: 1,
      },
    ],
  },
  {
    id: 'fetch',
    color: 'blue',
    name: 'Fetch',
    starter: true,
    steps: [
      {
        kind: 'fetch',
        text: 'Roll 8 dice. Choose one number; place or bury every die showing that number. Discard the rest.',
        count: 8,
      },
    ],
  },
  {
    id: 'beg',
    color: 'green',
    name: 'Beg',
    starter: true,
    steps: [
      {
        kind: 'beg',
        text: 'Take 1 treat, then take 1 more treat per pawprint on your grey (unscored) dogs.',
      },
    ],
  },

  // —— Future yellow ——
  {
    id: 'dig',
    color: 'yellow',
    name: 'Dig',
    starter: false,
    steps: [
      {
        kind: 'unimplemented',
        text: 'PLACEHOLDER: Raise or lower buried dice using your grey pawprints (future).',
      },
    ],
  },
  {
    id: 'retrieve',
    color: 'yellow',
    name: 'Retrieve',
    starter: false,
    steps: [
      {
        kind: 'unimplemented',
        text: 'PLACEHOLDER: Retrieve trick (future variety tile).',
      },
    ],
  },
  {
    id: 'track',
    color: 'yellow',
    name: 'Track',
    starter: false,
    steps: [
      {
        kind: 'unimplemented',
        text: 'PLACEHOLDER: Track trick (future variety tile).',
      },
    ],
  },
  {
    id: 'trot',
    color: 'yellow',
    name: 'Trot',
    starter: false,
    steps: [
      {
        kind: 'unimplemented',
        text: 'PLACEHOLDER: Move a die to another open spot, changing its value if needed (future).',
      },
    ],
  },

  // —— Future blue ——
  {
    id: 'guard',
    color: 'blue',
    name: 'Guard',
    starter: false,
    steps: [
      {
        kind: 'unimplemented',
        text: 'PLACEHOLDER: Name a number, then roll and keep matching faces (future).',
      },
    ],
  },
  {
    id: 'scavenge',
    color: 'blue',
    name: 'Scavenge',
    starter: false,
    steps: [
      {
        kind: 'unimplemented',
        text: 'PLACEHOLDER: Roll and discard dice showing fewer spots than your yard total (future).',
      },
    ],
  },
  {
    id: 'search',
    color: 'blue',
    name: 'Search',
    starter: false,
    steps: [
      {
        kind: 'unimplemented',
        text: 'PLACEHOLDER: Roll and take a set of dice that totals exactly 8 (future).',
      },
    ],
  },
  {
    id: 'hunt',
    color: 'blue',
    name: 'Hunt',
    starter: false,
    steps: [
      {
        kind: 'unimplemented',
        text: 'PLACEHOLDER: Hunt trick (future variety tile).',
      },
    ],
  },

  // —— Future purple ——
  {
    id: 'bolt',
    color: 'purple',
    name: 'Bolt',
    starter: false,
    steps: [
      {
        kind: 'unimplemented',
        text: 'PLACEHOLDER: Roll a sequence of dice; may stop early based on pawprints (future).',
      },
    ],
  },
  {
    id: 'dogpile',
    color: 'purple',
    name: 'Dogpile',
    starter: false,
    steps: [
      {
        kind: 'unimplemented',
        text: 'PLACEHOLDER: Roll yard dice plus extras from dogs on cards; may repeat (future).',
      },
    ],
  },
  {
    id: 'chase',
    color: 'purple',
    name: 'Chase',
    starter: false,
    steps: [
      {
        kind: 'unimplemented',
        text: 'PLACEHOLDER: Roll 1, then each repeat adds one more die (future).',
      },
    ],
  },
  {
    id: 'sprint',
    color: 'purple',
    name: 'Sprint',
    starter: false,
    steps: [
      {
        kind: 'unimplemented',
        text: 'PLACEHOLDER: Sprint trick (future variety tile).',
      },
    ],
  },

  // —— Future green ——
  {
    id: 'stay',
    color: 'green',
    name: 'Stay',
    starter: false,
    steps: [
      {
        kind: 'unimplemented',
        text: 'PLACEHOLDER: Stay trick (future variety tile).',
      },
    ],
  },
  {
    id: 'gobble',
    color: 'green',
    name: 'Gobble',
    starter: false,
    steps: [
      {
        kind: 'unimplemented',
        text: 'PLACEHOLDER: Gobble trick (future variety tile).',
      },
    ],
  },
  {
    id: 'play-dead',
    color: 'green',
    name: 'Play Dead',
    starter: false,
    steps: [
      {
        kind: 'unimplemented',
        text: 'PLACEHOLDER: Roll 1 die; bury it for treats, or place without treats (future).',
      },
    ],
  },
  {
    id: 'chew',
    color: 'green',
    name: 'Chew',
    starter: false,
    steps: [
      {
        kind: 'unimplemented',
        text: 'PLACEHOLDER: Double your treats, then take 1 more (future).',
      },
    ],
  },
];

export const SPOTS_TRICK_BY_ID: Readonly<Record<string, SpotsTrickDef>> = Object.fromEntries(
  SPOTS_TRICKS.map((t) => [t.id, t]),
);

export const SPOTS_STARTER_TRICK_IDS = SPOTS_TRICKS.filter((t) => t.starter).map((t) => t.id);

export function getSpotsTrick(trickId: string): SpotsTrickDef {
  const trick = SPOTS_TRICK_BY_ID[trickId];
  if (!trick) throw new Error(`Unknown Spots trick: ${trickId}`);
  return trick;
}
