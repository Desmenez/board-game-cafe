import { useId, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { Dialog } from '../ui';
import { cn } from '../../utils/cn';
import './game-kit.css';

export type SheetProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  className?: string;
};

/** Bottom sheet for secondary content on phone. Focus, Escape and scroll lock come from `Dialog`. */
export function Sheet({ open, onClose, title, children, className }: SheetProps) {
  const titleId = useId();
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      overlayClassName="gk-sheet-overlay"
      contentClassName={cn('gk-sheet', className)}
      aria-labelledby={titleId}
    >
      <div className="gk-sheet__header">
        <h2 id={titleId} className="gk-sheet__title">
          {title}
        </h2>
        <button type="button" className="gk-icon-button" aria-label="ปิด" onClick={onClose}>
          <X size={20} aria-hidden />
        </button>
      </div>
      <div className="gk-sheet__body">{children}</div>
    </Dialog>
  );
}
