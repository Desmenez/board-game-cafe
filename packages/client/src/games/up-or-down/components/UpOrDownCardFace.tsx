import { useState } from 'react';
import { UP_OR_DOWN_COLOR_HEX, upOrDownColorOf } from 'shared';
import { cn } from '../../../utils/cn';
import { upOrDownCardAlt, upOrDownCardImage } from '../art';

type Props = {
  n: number;
  className?: string;
  /** Show card back instead of face. */
  back?: boolean;
  backSrc?: string;
};

export function UpOrDownCardFace({ n, className, back, backSrc }: Props) {
  const [failed, setFailed] = useState(false);
  const color = upOrDownColorOf(n);
  const hex = UP_OR_DOWN_COLOR_HEX[color];
  const src = back ? (backSrc ?? '') : upOrDownCardImage(n);

  return (
    <div
      className={cn('uod-card', className)}
      style={{ ['--uod-color' as string]: hex }}
      title={back ? 'หลังการ์ด' : upOrDownCardAlt(n)}
    >
      {!failed && src ? (
        <img
          src={src}
          alt={back ? 'หลังการ์ด' : upOrDownCardAlt(n)}
          draggable={false}
          onError={() => setFailed(true)}
        />
      ) : (
        <div className="uod-card-stub" aria-hidden={false}>
          {back ? (
            <span>↑↓</span>
          ) : (
            <>
              <span>{n}</span>
              <span className="uod-card-stub-swatch" />
            </>
          )}
        </div>
      )}
    </div>
  );
}
