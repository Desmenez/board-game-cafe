import {
  SWD_PROGRESS_TOKENS,
  SWD_WONDERS,
  buildSwdStructureSlots,
  type SwdPlayerView,
} from 'shared';

/** Mid-to-late Age III mock for layout screenshots (stacked built cards + 4 wonders each). */
export function buildSwdPlayLayoutMock(opts?: {
  age?: 1 | 2 | 3;
  conflictPawn?: number;
  seatIndex?: 0 | 1;
}): SwdPlayerView {
  const age = opts?.age ?? 3;
  const conflictPawn = opts?.conflictPawn ?? 4;
  const seatIndex = opts?.seatIndex ?? 1;
  const slots = buildSwdStructureSlots(age);
  const myPlayerId = seatIndex === 0 ? 'p1' : 'p2';

  const p1Buildings = [
    'lumber-yard',
    'clay-pool',
    'quarry',
    'glassworks',
    'press',
    'altar',
    'theater',
    'baths',
    'apothecary',
    'scriptorium',
    'workshop',
    'tavern',
    'palisade',
    'garrison',
    'guard-tower',
    'courthouse',
  ];

  const p2Buildings = [
    'logging-camp',
    'clay-pit',
    'stone-pit',
    'glassblower',
    'drying-room',
    'scriptorium',
    'dispensary',
    'library',
    'school',
    'statue',
    'temple',
    'aqueduct',
    'forum',
    'caravansery',
    'customs-house',
    'barracks',
    'archery-range',
    'walls',
    'merchants-guild',
  ];

  return {
    phase: 'playing',
    age,
    myPlayerId,
    currentPlayerId: myPlayerId,
    canAct: true,
    players: [
      {
        id: 'p1',
        name: 'Alice Longname',
        coins: 11,
        buildings: p1Buildings,
        wonders: SWD_WONDERS.slice(0, 4).map((w, i) => ({
          wonderId: w.id,
          built: i < 2,
        })),
        progress: [SWD_PROGRESS_TOKENS[0]!.id],
        scienceSymbols: ['mortar', 'wheel', 'quill'],
      },
      {
        id: 'p2',
        name: 'Bob',
        coins: 8,
        buildings: p2Buildings,
        wonders: SWD_WONDERS.slice(4, 8).map((w, i) => ({
          wonderId: w.id,
          built: i < 3,
        })),
        progress: [SWD_PROGRESS_TOKENS[1]!.id, SWD_PROGRESS_TOKENS[2]!.id],
        scienceSymbols: ['gear', 'sundial', 'mortar'],
      },
    ],
    conflictPawn,
    conflictFromMySide: seatIndex === 0 ? -conflictPawn : conflictPawn,
    militaryLoot: [
      { pos: -6, coins: 5 },
      { pos: 3, coins: 2 },
      { pos: 6, coins: 5 },
    ],
    structure: slots.map((s, i) => ({
      slotIndex: s.index,
      row: s.row,
      col: s.col,
      absCol: s.absCol,
      accessible: s.coveredBy.length === 0,
      faceUp: s.faceUp,
      removed: false,
      card: s.faceUp
        ? {
            id: `demo-${i}`,
            name: `Card ${i}`,
            artKey: 'cards/lumber-yard',
            age,
            color: 'brown' as const,
            coinCost: 0,
            resourceCost: {},
            vp: 0,
            shields: 0,
            effects: [],
          }
        : null,
      cardBack: (age === 3 && !s.faceUp ? 'guild' : `age-${age}`) as
        | 'age-1'
        | 'age-2'
        | 'age-3'
        | 'guild',
    })),
    discard: [],
    boardProgress: SWD_PROGRESS_TOKENS.slice(0, 5),
    draftOffer: [],
    draftPickIndex: 0,
    wondersBuiltCount: 5,
    pendingDestroy: null,
    pendingLibrary: null,
    libraryOptions: [],
    ageStarterChooserId: null,
    buildCosts: {},
    wonderCosts: {},
    discardValue: 4,
    myUnbuiltWonders: SWD_WONDERS.slice(seatIndex === 0 ? 0 : 4, seatIndex === 0 ? 4 : 8).filter(
      (_, i) => (seatIndex === 0 ? i >= 2 : i >= 3),
    ),
    result: null,
    lastEvent: 'Age III — mid game',
    motion: null,
  };
}
