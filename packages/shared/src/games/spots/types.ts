import type { GameResult } from '../../platform/game.js';

export const SPOTS_ID = 'spots';

export const SPOTS_MIN_PLAYERS = 2;
export const SPOTS_MAX_PLAYERS = 4;
export const SPOTS_MAX_DOGS = 6;
/** Bust when buried yard total is strictly greater than this. Exactly 7 is safe. */
export const SPOTS_YARD_SAFE_MAX = 7;
export const SPOTS_DICE_TOTAL = 40;
export const SPOTS_TREAT_TOTAL = 20;
export const SPOTS_STARTING_DOGS = 2;
export const SPOTS_STARTING_TREATS = 1;

export type SpotsDieValue = 1 | 2 | 3 | 4 | 5 | 6;

export type SpotsTrickColor = 'red' | 'yellow' | 'purple' | 'blue' | 'green';

export type SpotsPhase = 'playing' | 'game_over';

/** High-level turn interaction mode for the active player. */
export type SpotsTurnMode =
  | 'choose'
  | 'placing'
  | 'fetch-choose'
  | 'may-roll'
  | 'may-repeat';

export interface SpotsDogDef {
  id: string;
  name: string;
  /** Required die faces for empty spots (grey side). */
  spots: SpotsDieValue[];
  /** Pawprints on the grey side (0–2). */
  pawprints: 0 | 1 | 2;
  /**
   * PLACEHOLDER — no official dog list was available when this was authored.
   * Replace with real card data later; keep `id` stable if possible.
   */
  placeholder: true;
}

export interface SpotsTrickStep {
  /** Short machine-readable kind used by the engine (starter tricks only). */
  kind:
    | 'howl-draw'
    | 'roll'
    | 'may-roll'
    | 'may-repeat-roll'
    | 'roll-over'
    | 'fetch'
    | 'beg'
    | 'unimplemented';
  /** Human-readable step text for UI / future tricks. */
  text: string;
  /** Dice count for roll / may-roll / may-repeat-roll. */
  count?: number;
}

export interface SpotsTrickDef {
  id: string;
  color: SpotsTrickColor;
  name: string;
  steps: SpotsTrickStep[];
  /** Included in every v1 game. */
  starter: boolean;
}

export interface SpotsDogInstance {
  instanceId: string;
  dogId: string;
  /** Blue (scored) side when true; grey (unscored) when false. */
  scored: boolean;
  /** Parallel to dog def spots; null = empty. Cleared when scored. */
  placedDice: Array<SpotsDieValue | null>;
}

export interface SpotsPlayer {
  id: string;
  name: string;
  dogs: SpotsDogInstance[];
  /** Buried die faces in the yard. */
  yard: SpotsDieValue[];
  treats: number;
}

export interface SpotsTrickTile {
  trickId: string;
  faceUp: boolean;
  treats: number;
}

export interface SpotsPendingDie {
  /** Stable index within the current pending roll. */
  index: number;
  value: SpotsDieValue;
  /** False until placed or buried (or discarded for fetch non-chosen faces). */
  resolved: boolean;
}

export interface SpotsTurnState {
  mode: SpotsTurnMode;
  /** Active trick while mid-trick; null during choose. */
  trickId: string | null;
  stepIndex: number;
  pending: SpotsPendingDie[];
  /** True until the first place/bury on this pending roll — treat reroll allowed. */
  canReroll: boolean;
  /** For may-roll / may-repeat: how many dice the optional roll uses. */
  optionalCount: number;
  /** Raw fetch roll before a number is chosen. */
  fetchRoll: SpotsDieValue[];
}

export interface SpotsState {
  phase: SpotsPhase;
  playerOrder: string[];
  currentPlayerId: string;
  players: Record<string, SpotsPlayer>;
  dogDeck: string[];
  tricks: SpotsTrickTile[];
  diceSupply: number;
  treatSupply: number;
  turn: SpotsTurnState;
  lastEvent: string;
  result: GameResult | null;
  /** Per-room monotonic counter for dog instance ids (never share across rooms). */
  nextInstanceSeq: number;
}

export type SpotsAction =
  | { type: 'choose-trick'; trickId: string }
  | { type: 'slow-score' }
  | { type: 'reroll-with-treat' }
  | { type: 'place-die'; dieIndex: number; dogInstanceId: string; spotIndex: number }
  | { type: 'bury-die'; dieIndex: number }
  | { type: 'bury-remaining' }
  | { type: 'choose-fetch-number'; value: SpotsDieValue }
  | { type: 'decide-optional'; doIt: boolean };

export interface SpotsPublicPlayer {
  id: string;
  name: string;
  dogs: SpotsDogInstance[];
  yard: SpotsDieValue[];
  yardTotal: number;
  treats: number;
  scoredCount: number;
  greyCount: number;
  pawprintsOnGrey: number;
  canSlowScore: boolean;
}

export interface SpotsPlayerView {
  phase: SpotsPhase;
  playerOrder: string[];
  currentPlayerId: string;
  canAct: boolean;
  players: SpotsPublicPlayer[];
  myPlayerId: string;
  tricks: SpotsTrickTile[];
  diceSupply: number;
  treatSupply: number;
  dogDeckCount: number;
  turn: SpotsTurnState;
  lastEvent: string;
  result: GameResult | null;
  /** Dog definitions keyed by id (for rendering spots / names). */
  dogDefs: Record<string, SpotsDogDef>;
  /** Trick definitions for the six tiles in play (+ lookup). */
  trickDefs: Record<string, SpotsTrickDef>;
}

export function spotsYardTotal(yard: readonly SpotsDieValue[]): number {
  return yard.reduce((sum, v) => sum + v, 0);
}

export function spotsIsBust(yard: readonly SpotsDieValue[]): boolean {
  return spotsYardTotal(yard) > SPOTS_YARD_SAFE_MAX;
}

export function spotsDogComplete(dog: SpotsDogInstance): boolean {
  if (dog.scored) return false;
  return dog.placedDice.every((d) => d != null);
}

export function spotsPawprintsOnGrey(
  dogs: readonly SpotsDogInstance[],
  dogDefs: Record<string, SpotsDogDef>,
): number {
  let total = 0;
  for (const dog of dogs) {
    if (dog.scored) continue;
    total += dogDefs[dog.dogId]?.pawprints ?? 0;
  }
  return total;
}

export function spotsHasCompleteGrey(dogs: readonly SpotsDogInstance[]): boolean {
  return dogs.some((d) => spotsDogComplete(d));
}

export function spotsAllGreyComplete(dogs: readonly SpotsDogInstance[]): boolean {
  const grey = dogs.filter((d) => !d.scored);
  return grey.length > 0 && grey.every((d) => spotsDogComplete(d));
}

export function spotsScoredCount(dogs: readonly SpotsDogInstance[]): number {
  return dogs.filter((d) => d.scored).length;
}

export function createEmptySpotsTurn(): SpotsTurnState {
  return {
    mode: 'choose',
    trickId: null,
    stepIndex: 0,
    pending: [],
    canReroll: false,
    optionalCount: 0,
    fetchRoll: [],
  };
}
