import { useState } from 'react';
import { kingdominoDominoUrls, KINGDOMINO_STUBS } from '../art';
import { cn } from '../../../utils/cn';

type Props = {
  number: number;
  variant?: 'front' | 'back' | 'left' | 'right';
  className?: string;
  alt?: string;
  style?: React.CSSProperties;
};

export function KingdominoDomino({ number, variant = 'front', className, alt, style }: Props) {
  const urls = kingdominoDominoUrls(number);
  const src =
    variant === 'back'
      ? urls.back
      : variant === 'left'
        ? urls.left
        : variant === 'right'
          ? urls.right
          : urls.front;
  const [failed, setFailed] = useState(false);

  return (
    <img
      src={failed ? KINGDOMINO_STUBS.domino : src}
      alt={alt ?? `โดมิโน #${number}`}
      className={cn('kd-domino-img', className)}
      style={style}
      draggable={false}
      onError={() => setFailed(true)}
    />
  );
}
