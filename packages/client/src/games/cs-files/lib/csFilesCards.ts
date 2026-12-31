import type { CsFilesCardDef, CsFilesPlayerView } from 'shared';

export type CsFilesCardKind = 'evidence' | 'means';

export const CS_FILES_KIND_LABEL: Record<CsFilesCardKind, string> = {
  evidence: 'หลักฐาน',
  means: 'วิธีฆ่า',
};

export const CS_FILES_MAX_ROUNDS = 3;

/** A pair being put together: the murderer's answer, or an accusation. */
export type CsFilesPick = {
  ownerId: string | null;
  evidenceId: string | null;
  meansId: string | null;
};

export const EMPTY_PICK: CsFilesPick = { ownerId: null, evidenceId: null, meansId: null };

/** Both cards must belong to one player: picking on another board starts over there. */
export function pickCard(
  pick: CsFilesPick,
  ownerId: string,
  kind: CsFilesCardKind,
  cardId: string,
): CsFilesPick {
  const same = pick.ownerId === ownerId;
  return {
    ownerId,
    evidenceId: kind === 'evidence' ? cardId : same ? pick.evidenceId : null,
    meansId: kind === 'means' ? cardId : same ? pick.meansId : null,
  };
}

export function findCsFilesCard(gs: CsFilesPlayerView, cardId: string | null | undefined) {
  if (!cardId) return null;
  for (const seat of gs.seats) {
    const evidence = seat.brownCards.find((card: CsFilesCardDef) => card.id === cardId);
    if (evidence) return { card: evidence, kind: 'evidence' as const, owner: seat };
    const means = seat.blueCards.find((card: CsFilesCardDef) => card.id === cardId);
    if (means) return { card: means, kind: 'means' as const, owner: seat };
  }
  return null;
}
