export interface GoodCrittersLobbyOptions {
  /** Official optional: max 3 consecutive Boss rounds then forced pass + bonus loot. */
  limitedBossTerms: boolean;
  /** Official optional: Payoff cards + YES/NO bribe tokens. */
  payoffs: boolean;
}

export function defaultGoodCrittersLobbyOptions(): GoodCrittersLobbyOptions {
  return { limitedBossTerms: false, payoffs: false };
}

export function parseGoodCrittersLobbyOptions(raw: unknown): GoodCrittersLobbyOptions {
  const base = defaultGoodCrittersLobbyOptions();
  if (!raw || typeof raw !== 'object') return base;
  const o = raw as Record<string, unknown>;
  return {
    limitedBossTerms:
      typeof o.limitedBossTerms === 'boolean' ? o.limitedBossTerms : base.limitedBossTerms,
    payoffs: typeof o.payoffs === 'boolean' ? o.payoffs : base.payoffs,
  };
}
