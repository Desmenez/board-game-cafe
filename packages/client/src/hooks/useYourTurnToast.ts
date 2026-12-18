import { useEffect } from 'react';
import { YOUR_TURN_TOAST_ID } from '../notifications/deliver';
import { reportAwaitingMe } from '../notifications/turnScope';
import './your-turn.css';

export { YOUR_TURN_TOAST_ID };
/** Toggled on `document.documentElement` while input is awaited from the local player. */
export const YOUR_TURN_FRAME_CLASS = 'bgc-your-turn';

/**
 * กรอบเหลือง + report สัญญาณ "รอ input จากเรา" ให้ RoomPage เป็นเจ้าของ delivery คนเดียว
 * (`isYourTurn` = awaiting my decision, ไม่ใช่แค่ currentPlayer === me)
 *
 * Delivery / turn-key / rising-edge อยู่ที่ `useGenericTurnNotifications` —
 * hook นี้ไม่ยิง toast เอง (กัน fingerprint ค้างจาก effect ordering).
 */
export function useYourTurnToast(isYourTurn: boolean, enabled = true) {
  // Report during render so the parent RoomPage effect sees this commit's value
  // (child effects run before parent effects, but child render runs before both).
  if (enabled) {
    reportAwaitingMe(isYourTurn);
  }

  useEffect(() => {
    const root = document.documentElement;
    const showFrame = enabled && isYourTurn;
    root.classList.toggle(YOUR_TURN_FRAME_CLASS, showFrame);
    return () => {
      root.classList.remove(YOUR_TURN_FRAME_CLASS);
    };
  }, [enabled, isYourTurn]);
}
