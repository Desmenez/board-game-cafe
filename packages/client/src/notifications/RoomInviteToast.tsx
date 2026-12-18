import { useState } from 'react';
import type { RoomInviteEvent } from 'shared';
import { NOTIFICATION_INVITE_CARD_URL } from './assets';
import './notification-ui.css';

type Props = {
  invite: RoomInviteEvent;
  visible: boolean;
  busy?: boolean;
  onAccept: () => void;
  onDismiss: () => void;
};

export function RoomInviteToast({ invite, visible, busy, onAccept, onDismiss }: Props) {
  const [cardFailed, setCardFailed] = useState(false);

  return (
    <div
      className={`bgc-room-invite-toast${visible ? ' is-visible' : ''}`}
      role="alertdialog"
      aria-label={`${invite.fromName} ชวนคุณเข้าห้อง ${invite.roomCode}`}
    >
      <div className="relative">
        {cardFailed ? (
          <div className="bgc-room-invite-toast__card bgc-room-invite-toast__card--missing" />
        ) : (
          <img
            className="bgc-room-invite-toast__card"
            src={NOTIFICATION_INVITE_CARD_URL}
            alt=""
            decoding="async"
            onError={() => setCardFailed(true)}
          />
        )}
        <div className="bgc-room-invite-toast__overlay">
          <p className="bgc-room-invite-toast__from">{invite.fromName}</p>
          <p className="bgc-room-invite-toast__game">{invite.gameName}</p>
        </div>
      </div>
      <div className="bgc-room-invite-toast__body">
        <p className="bgc-room-invite-toast__copy">
          <strong>{invite.fromName}</strong> ชวนคุณเข้าห้อง {invite.roomCode}
        </p>
        <div className="bgc-room-invite-toast__actions">
          <button
            type="button"
            className="bgc-room-invite-toast__btn bgc-room-invite-toast__btn--accept"
            disabled={busy}
            onClick={onAccept}
          >
            รับคำเชิญ
          </button>
          <button
            type="button"
            className="bgc-room-invite-toast__btn bgc-room-invite-toast__btn--dismiss"
            disabled={busy}
            onClick={onDismiss}
          >
            ปิด
          </button>
        </div>
      </div>
    </div>
  );
}
