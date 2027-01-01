import { useRef } from 'react';
import { Maximize2, Minus, Plus } from 'lucide-react';
import {
  TransformComponent,
  TransformWrapper,
  type ReactZoomPanPinchContentRef,
} from 'react-zoom-pan-pinch';
import { TicketToRideBoard, type TicketToRideBoardProps } from './TicketToRideBoard';

/**
 * Pan/zoom viewport around the printed board: mouse wheel or trackpad scroll, two-finger
 * pinch, or the buttons. Track and city hits are excluded from panning so taps still claim.
 */
export function TtrBoardStage(boardProps: TicketToRideBoardProps) {
  const transformRef = useRef<ReactZoomPanPinchContentRef>(null);

  return (
    <div className="ttr-board-stage">
      <div className="ttr-board-stage__viewport">
        <TransformWrapper
          ref={transformRef}
          minScale={1}
          maxScale={4}
          initialScale={1}
          centerOnInit
          doubleClick={{ disabled: true }}
          wheel={{ step: 0.003 }}
          panning={{ allowLeftClickPan: true, excluded: ['ttr-slot', 'ttr-city'] }}
        >
          <TransformComponent
            wrapperClass="ttr-board-stage__rz-wrapper"
            contentClass="ttr-board-stage__rz-content"
          >
            <TicketToRideBoard {...boardProps} />
          </TransformComponent>
        </TransformWrapper>
      </div>
      <div className="ttr-zoom" role="group" aria-label="ซูมแผนที่">
        <button
          type="button"
          className="ttr-zoom__btn"
          aria-label="ซูมเข้า"
          onClick={() => transformRef.current?.zoomIn(0.25)}
        >
          <Plus size={16} aria-hidden />
        </button>
        <button
          type="button"
          className="ttr-zoom__btn"
          aria-label="ซูมออก"
          onClick={() => transformRef.current?.zoomOut(0.25)}
        >
          <Minus size={16} aria-hidden />
        </button>
        <button
          type="button"
          className="ttr-zoom__btn"
          aria-label="รีเซ็ตมุมมอง"
          onClick={() => transformRef.current?.resetTransform()}
        >
          <Maximize2 size={15} aria-hidden />
        </button>
      </div>
    </div>
  );
}
