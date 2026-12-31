import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';
import './game-kit.css';

export type GameCardProps = {
  /** Face image. Use `children` instead for a face drawn in markup. */
  src?: string;
  /** Back image. Without it a neutral patterned back is drawn. */
  backSrc?: string;
  /** Accessible name of the face. When face-down, `hiddenLabel` is announced instead. */
  label: string;
  hiddenLabel?: string;
  faceDown?: boolean;
  selected?: boolean;
  /** Visibly unavailable. With `onClick`, the button is also disabled. */
  disabled?: boolean;
  /** Width step; height follows the 63:88 card ratio. Override `--gk-card-w` for anything else. */
  size?: 'sm' | 'md' | 'lg';
  onClick?: () => void;
  children?: ReactNode;
  className?: string;
};

/** One playing card: face, back, flip, selected and unavailable states. Only for games with cards. */
export function GameCard({
  src,
  backSrc,
  label,
  hiddenLabel = 'การ์ดคว่ำ',
  faceDown = false,
  selected = false,
  disabled = false,
  size = 'md',
  onClick,
  children,
  className,
}: GameCardProps) {
  const name = faceDown ? hiddenLabel : label;
  const sides = (
    <span className="gk-card__flip" aria-hidden>
      <span className="gk-card__side gk-card__side--front">
        {/* A face-down card must not ship its face to the DOM. */}
        {faceDown ? null : src ? <img src={src} alt="" draggable={false} /> : children}
      </span>
      <span className="gk-card__side gk-card__side--back">
        {backSrc ? <img src={backSrc} alt="" draggable={false} /> : null}
      </span>
    </span>
  );
  const shared = {
    className: cn('gk-card', className),
    'data-size': size,
    'data-face-down': faceDown,
    'data-selected': selected,
    'data-disabled': disabled,
  };
  if (onClick) {
    return (
      <button
        type="button"
        {...shared}
        aria-label={name}
        aria-pressed={selected}
        disabled={disabled}
        onClick={onClick}
      >
        {sides}
      </button>
    );
  }
  return (
    <span {...shared} role="img" aria-label={name}>
      {sides}
    </span>
  );
}
