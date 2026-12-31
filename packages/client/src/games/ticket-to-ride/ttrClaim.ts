import type { TtrCardColor, TtrClaimOption, TtrTrainColor } from 'shared';
import { TTR_TRAIN_COLOR_LABEL } from './ttrLabels';

/** Cards the viewer has picked from their hand to pay for the selected route. */
export type TtrClaimPayment = {
  color: TtrCardColor | null;
  colorCards: number;
  locomotives: number;
};

export const TTR_EMPTY_PAYMENT: TtrClaimPayment = { color: null, colorCards: 0, locomotives: 0 };

/** The server-offered option this payment equals, if any. The client never invents one. */
export function ttrMatchClaimOption(
  payment: TtrClaimPayment,
  options: TtrClaimOption[],
): TtrClaimOption | null {
  if (payment.colorCards === 0 && payment.locomotives > 0) {
    return options.find((o) => o.colorCards === 0 && o.locomotives === payment.locomotives) ?? null;
  }
  if (payment.color == null || payment.colorCards <= 0) return null;
  return (
    options.find(
      (o) =>
        o.color === payment.color &&
        o.colorCards === payment.colorCards &&
        o.locomotives === payment.locomotives,
    ) ?? null
  );
}

/** Tapping a stack adds one card of it; past what is held it wraps back to none. */
export function ttrTapPayment(
  prev: TtrClaimPayment,
  color: TtrTrainColor,
  hand: Record<TtrTrainColor, number>,
): TtrClaimPayment {
  if (color === 'locomotive') {
    return { ...prev, locomotives: prev.locomotives >= hand.locomotive ? 0 : prev.locomotives + 1 };
  }
  if (prev.color !== color) return { color, colorCards: 1, locomotives: prev.locomotives };
  const next = prev.colorCards >= hand[color] ? 0 : prev.colorCards + 1;
  return { color: next === 0 ? null : color, colorCards: next, locomotives: prev.locomotives };
}

export function ttrOptionLabel(option: {
  color: TtrCardColor;
  colorCards: number;
  locomotives: number;
}): string {
  const parts: string[] = [];
  if (option.colorCards > 0) {
    parts.push(`${TTR_TRAIN_COLOR_LABEL[option.color]} ×${option.colorCards}`);
  }
  if (option.locomotives > 0) {
    parts.push(`${TTR_TRAIN_COLOR_LABEL.locomotive} ×${option.locomotives}`);
  }
  return parts.join(' + ');
}

/** Options that cost the same cards (e.g. locomotives only, offered once per colour) shown once. */
export function ttrDistinctOptions<T extends Parameters<typeof ttrOptionLabel>[0]>(
  options: T[],
): T[] {
  const seen = new Set<string>();
  return options.filter((option) => {
    const label = ttrOptionLabel(option);
    if (seen.has(label)) return false;
    seen.add(label);
    return true;
  });
}
