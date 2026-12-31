import { useId, type ReactNode } from 'react';
import { Dialog } from '../ui';
import { cn } from '../../utils/cn';
import './game-kit.css';

export type GameDialogProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  /** Choices, a target picker, a card preview… */
  children?: ReactNode;
  /** `Button`s, cancel first and the confirming action last. */
  actions?: ReactNode;
  /** false = cannot be closed with Escape or the backdrop (forced choices, secret reveals). */
  dismissible?: boolean;
  size?: 'md' | 'lg';
  className?: string;
};

/**
 * The dialog every game uses for confirmations and choices.
 * Do not hand-write `role="dialog"` in a game.
 */
export function GameDialog({
  open,
  onClose,
  title,
  description,
  children,
  actions,
  dismissible = true,
  size = 'md',
  className,
}: GameDialogProps) {
  const titleId = useId();
  const descriptionId = useId();
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      dismissible={dismissible}
      overlayClassName="room-night-dialog-overlay"
      contentClassName={cn(
        'room-night-dialog gk-dialog',
        size === 'lg' && 'gk-dialog--lg',
        className,
      )}
      aria-labelledby={titleId}
      aria-describedby={description != null ? descriptionId : undefined}
    >
      <>
        <h2 id={titleId} className="gk-dialog__title">
          {title}
        </h2>
        {description != null ? (
          <p id={descriptionId} className="gk-dialog__description">
            {description}
          </p>
        ) : null}
        {children != null ? <div className="gk-dialog__body">{children}</div> : null}
        {actions != null ? <div className="gk-dialog__footer">{actions}</div> : null}
      </>
    </Dialog>
  );
}
