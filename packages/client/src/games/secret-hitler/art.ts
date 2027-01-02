import { imageMap } from '../../imageMap';

const art = imageMap.secretHitler;

export const SH_ASPECT = {
  role: 310 / 452,
  party: 387 / 569,
  ballot: 720 / 490,
  policy: 314 / 480,
} as const;

export function shCoverUrl(): string {
  return art.cover;
}

export function shBoardLiberalUrl(): string {
  return art.boards.liberal;
}

export function shBoardFascistUrl(playerCount: number): string {
  return playerCount <= 6 ? art.boards.fascist5to6 : art.boards.fascist7to8;
}

export function shElectionMarkerUrl(): string {
  return art.boards.electionMarker;
}

export function shDrawPileUrl(): string {
  return art.boards.drawPile;
}

export function shDiscardPileUrl(): string {
  return art.boards.discardPile;
}

export function shRoleUrl(artKey: string | null | undefined): string {
  if (!artKey) return art.roles.back;
  const map = art.roles as Record<string, string>;
  return map[artKey] ?? art.roles.back;
}

export function shRoleBackUrl(): string {
  return art.roles.back;
}

export function shPartyUrl(party: 'liberal' | 'fascist'): string {
  return art.party[party];
}

export function shPartyBackUrl(): string {
  return art.party.back;
}

export function shPolicyUrl(type: 'liberal' | 'fascist'): string {
  return art.policies[type];
}

export function shPolicyBackUrl(): string {
  return art.policies.back;
}

export function shBallotUrl(kind: 'ja' | 'nein' | 'back'): string {
  return art.ballots[kind];
}

export function shPlacardUrl(
  kind: 'president' | 'chancellor' | 'previouslyElectedPresident' | 'previouslyElectedChancellor',
): string {
  return art.placards[kind];
}
