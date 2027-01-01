import { useState } from 'react';
import { SPY_CARD_URL, spyfallLocationImage } from './cardMeta';

type Props = {
  isSpy: boolean;
  locationName?: string;
  roleName?: string;
  useRoles: boolean;
};

/** Your own card for this round. The art is optional: a missing image just drops out. */
export function SpyfallRoleCard({ isSpy, locationName, roleName, useRoles }: Props) {
  const src = isSpy
    ? SPY_CARD_URL
    : locationName
      ? spyfallLocationImage(locationName.toLowerCase().replace(/\s+/g, '-'))
      : '';
  const [brokenSrc, setBrokenSrc] = useState<string | null>(null);

  return (
    <div className="sf-card" data-spy={isSpy}>
      {src && brokenSrc !== src ? (
        <img src={src} alt="" draggable={false} onError={() => setBrokenSrc(src)} />
      ) : null}
      <div className="sf-card__body">
        <p className="sf-card__title">{isSpy ? 'Spy' : (locationName ?? 'สถานที่')}</p>
        <p className="sf-card__sub">
          {isSpy
            ? 'คุณไม่รู้สถานที่ — หาจากคำถาม'
            : useRoles && roleName
              ? roleName
              : 'คุณอยู่ที่นี่'}
        </p>
      </div>
    </div>
  );
}
