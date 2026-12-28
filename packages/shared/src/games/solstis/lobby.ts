export interface SolstisLobbyOptions {
  /**
   * Include the Evil Spirit in the Spirit draw pile.
   * Rulebook recommends removing it for first games — default excluded.
   */
  includeEvilSpirit: boolean;
}

export function defaultSolstisLobbyOptions(): SolstisLobbyOptions {
  return { includeEvilSpirit: false };
}

export function parseSolstisLobbyOptions(raw: unknown): SolstisLobbyOptions {
  const base = defaultSolstisLobbyOptions();
  if (!raw || typeof raw !== 'object') return base;
  const o = raw as Record<string, unknown>;
  return {
    includeEvilSpirit:
      typeof o.includeEvilSpirit === 'boolean' ? o.includeEvilSpirit : base.includeEvilSpirit,
  };
}
