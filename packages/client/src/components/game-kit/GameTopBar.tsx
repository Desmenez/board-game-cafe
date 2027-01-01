import type { ReactNode } from 'react';
import { Button, Icon } from '../ui';
import { cn } from '../../utils/cn';
import './game-kit.css';

export type GameTopBarProps = {
  /** Game name. */
  title: string;
  /** One short line: room code, round, phase. */
  meta?: ReactNode;
  /** `TurnBanner` — the single place that says who acts. */
  turn?: ReactNode;
  /** `TurnSteps` — the parts of a turn, for games whose turn has more than one. */
  steps?: ReactNode;
  /** Extra controls (rules, sound). Shown before the session buttons. */
  actions?: ReactNode;
  /** Shows the leave button. The confirmation belongs to the caller (RoomPage). */
  onLeave?: () => void;
  /** Shows the restart button; pass it only for the host. */
  onRestart?: () => void;
  className?: string;
};

export function GameTopBar({
  title,
  meta,
  turn,
  steps,
  actions,
  onLeave,
  onRestart,
  className,
}: GameTopBarProps) {
  const hasActions = actions != null || onLeave != null || onRestart != null;
  return (
    <div className={cn('gk-topbar', className)}>
      <div className="gk-topbar__id">
        <h1 className="gk-topbar__title">{title}</h1>
        {meta != null ? <div className="gk-topbar__meta">{meta}</div> : null}
      </div>
      {turn != null ? <div className="gk-topbar__turn">{turn}</div> : null}
      {steps != null ? <div className="gk-topbar__steps">{steps}</div> : null}
      {hasActions ? (
        <div className="gk-topbar__actions">
          {actions}
          {onRestart ? (
            <Button variant="secondary" size="sm" onClick={onRestart} aria-label="รีห้อง">
              <Icon name="restart" size={16} />
              <span className="gk-topbar__label">รีห้อง</span>
            </Button>
          ) : null}
          {onLeave ? (
            <Button variant="danger" size="sm" onClick={onLeave}>
              <Icon name="logOut" size={16} />
              ออก
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
