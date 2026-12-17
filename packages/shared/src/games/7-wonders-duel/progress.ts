import type { SwdProgressDef } from './types.js';

/** All 10 base-game progress tokens. */
export const SWD_PROGRESS_TOKENS: readonly SwdProgressDef[] = [
  {
    id: 'agriculture',
    name: 'Agriculture',
    artKey: 'progress/agriculture',
    effects: [
      { kind: 'coins', amount: 6 },
      { kind: 'vp', amount: 4 },
    ],
  },
  {
    id: 'architecture',
    name: 'Architecture',
    artKey: 'progress/architecture',
    effects: [{ kind: 'architecture' }],
  },
  {
    id: 'economy',
    name: 'Economy',
    artKey: 'progress/economy',
    effects: [{ kind: 'economy' }],
  },
  {
    id: 'law',
    name: 'Law',
    artKey: 'progress/law',
    effects: [{ kind: 'science', symbol: 'law' }],
  },
  {
    id: 'masonry',
    name: 'Masonry',
    artKey: 'progress/masonry',
    effects: [{ kind: 'masonry' }],
  },
  {
    id: 'mathematics',
    name: 'Mathematics',
    artKey: 'progress/mathematics',
    effects: [{ kind: 'mathematics' }],
  },
  {
    id: 'philosophy',
    name: 'Philosophy',
    artKey: 'progress/philosophy',
    effects: [{ kind: 'vp', amount: 7 }],
  },
  {
    id: 'strategy',
    name: 'Strategy',
    artKey: 'progress/strategy',
    effects: [{ kind: 'strategy' }],
  },
  {
    id: 'theology',
    name: 'Theology',
    artKey: 'progress/theology',
    effects: [{ kind: 'theology' }],
  },
  {
    id: 'urbanism',
    name: 'Urbanism',
    artKey: 'progress/urbanism',
    effects: [
      { kind: 'coins', amount: 6 },
      { kind: 'urbanism' },
    ],
  },
] as const;

const BY_ID = new Map(SWD_PROGRESS_TOKENS.map((t) => [t.id, t]));

export function getSwdProgress(id: string): SwdProgressDef {
  const token = BY_ID.get(id);
  if (!token) throw new Error(`Unknown 7WD progress token: ${id}`);
  return token;
}
