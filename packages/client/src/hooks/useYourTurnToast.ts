import { useEffect, useRef } from 'react';
import { YOUR_TURN_TOAST_ID } from '../notifications/deliver';
import { applyAwaitingMeTransition } from '../notifications/awaitingTransition';
import './your-turn.css';

export { YOUR_TURN_TOAST_ID };
/** Toggled on `document.documentElement` while input is awaited from the local player. */
export const YOUR_TURN_FRAME_CLASS = 'bgc-your-turn';

/**
 * กรอบเหลือง + แจ้งเตือนเมื่อเกมเริ่มรอ input จากเรา
 * (`isYourTurn` = awaiting my decision, ไม่ใช่แค่ currentPlayer === me)
 *
 * - ไม่ยิงตอน mount / โหลด state แรก
 * - ไม่ยิงซ้ำตอน reconnect/resync/refresh ของตาเดิม (turn key ใน sessionStorage)
 * - ไม่ยิงซ้ำตอนเดินต่อเนื่องในตาเดิม (Can't Stop / 7WD Play Again / TTD 2 camels)
 */
export function useYourTurnToast(isYourTurn: boolean, enabled = true) {
  const prevRef = useRef<boolean | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    const showFrame = enabled && isYourTurn;
    root.classList.toggle(YOUR_TURN_FRAME_CLASS, showFrame);
    return () => {
      root.classList.remove(YOUR_TURN_FRAME_CLASS);
    };
  }, [enabled, isYourTurn]);

  useEffect(() => {
    if (!enabled) {
      prevRef.current = isYourTurn;
      return;
    }
    const { nextPrev } = applyAwaitingMeTransition(isYourTurn, prevRef.current);
    prevRef.current = nextPrev;
  }, [enabled, isYourTurn]);
}
