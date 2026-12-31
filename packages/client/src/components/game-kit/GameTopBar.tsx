import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';
import './game-kit.css';

export type GameTopBarProps = {
  /** Game name. */
  title: string;
  /** One short line: room code, round, phase. */
  meta?: ReactNode;
  /** `TurnBanner` — the single place that says who acts. */
  turn?: ReactNode;
  /** Session controls (rules, sound, restart, leave). */
  actions?: ReactNode;
  className?: string;
};

export function GameTopBar({ title, meta, turn, actions, className }: GameTopBarProps) {
  return (
    <div className={cn('gk-topbar', className)}>
      <div className="gk-topbar__id">
        <h1 className="gk-topbar__title">{title}</h1>
        {meta != null ? <div className="gk-topbar__meta">{meta}</div> : null}
      </div>
      {turn != null ? <div className="gk-topbar__turn">{turn}</div> : null}
      {actions != null ? <div className="gk-topbar__actions">{actions}</div> : null}
    </div>
  );
}
