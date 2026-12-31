import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import { cn } from '../../utils/cn';
import './game-kit.css';

export type NoticeTone = 'info' | 'error' | 'success';

export type NoticeProps = {
  tone?: NoticeTone;
  children: ReactNode;
  /** Shows a close button when set. */
  onDismiss?: () => void;
  className?: string;
};

/**
 * An inline message for something the table does not show by itself,
 * or for a rejected action. Not for "it is your turn" — that is `TurnBanner`.
 */
export function Notice({ tone = 'info', children, onDismiss, className }: NoticeProps) {
  return (
    <div
      className={cn('gk-notice', className)}
      data-tone={tone}
      role={tone === 'error' ? 'alert' : 'status'}
    >
      <div className="gk-notice__body">{children}</div>
      {onDismiss ? (
        <button type="button" className="gk-icon-button" aria-label="ปิด" onClick={onDismiss}>
          <X size={18} aria-hidden />
        </button>
      ) : null}
    </div>
  );
}
