import { getSwdProgressTooltip, type SwdProgressDef } from 'shared';
import { Tooltip } from '../../../components/ui';
import type { ReactElement } from 'react';

type Props = {
  token: SwdProgressDef;
  children: ReactElement;
  /** Skip tooltip for face-down / unknown backs. */
  disabled?: boolean;
  className?: string;
};

export function SwdProgressTooltipContent({ token }: { token: SwdProgressDef }) {
  const copy = getSwdProgressTooltip(token.id);
  if (!copy) {
    return <p className="text-sm font-semibold text-white">{token.name}</p>;
  }
  return (
    <div className="space-y-1 text-white">
      <p className="text-sm font-semibold leading-tight">
        {copy.nameEn}
        <span className="font-normal text-white/75"> · {copy.nameTh}</span>
      </p>
      <p className="text-[0.75rem] leading-snug text-white/90">{copy.effectTh}</p>
    </div>
  );
}

/** Wraps a progress token face with bilingual effect tooltip. */
export function SwdProgressTooltip({ token, children, disabled, className }: Props) {
  if (disabled) return children;
  return (
    <Tooltip className={className} content={<SwdProgressTooltipContent token={token} />}>
      {children}
    </Tooltip>
  );
}
