import { createPortal } from 'react-dom';
import { dixitCardAlt, dixitCardFaceSrc } from './art';

type Props = {
  cardId: string | null;
  onClose: () => void;
};

export function DixitZoom({ cardId, onClose }: Props) {
  if (!cardId || typeof document === 'undefined') return null;
  return createPortal(
    <div
      className="modal-overlay dx-zoom-overlay"
      role="dialog"
      aria-modal
      aria-label={dixitCardAlt(cardId)}
      onClick={onClose}
    >
      <div className="dx-zoom" onClick={(e) => e.stopPropagation()}>
        <img src={dixitCardFaceSrc(cardId, 'zoom')} alt={dixitCardAlt(cardId)} />
        <button type="button" className="dx-zoom__close" onClick={onClose}>
          ปิด
        </button>
      </div>
    </div>,
    document.body,
  );
}
