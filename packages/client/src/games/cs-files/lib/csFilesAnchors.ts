/** Where a player's badge sits on their board; it leaves from here when they accuse. */
export const csFilesBadgeAnchor = (playerId: string) => `csf-badge:${playerId}`;

/** A suspect's board: an accusation lands here. */
export const csFilesSuspectAnchor = (playerId: string) => `csf-suspect:${playerId}`;
