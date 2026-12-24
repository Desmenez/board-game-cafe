import { useState } from 'react';
import type { CarcassonneColor } from 'shared';
import { carcassonneMeepleImageUrl } from './tileArtMap';

const FILL: Record<CarcassonneColor, string> = {
  yellow: '#e6b422',
  red: '#c23b22',
  green: '#2f7d32',
  blue: '#2b6cb0',
  black: '#2d2d2d',
};

type Props = {
  color: CarcassonneColor;
  /** Farmers lie down. */
  farmer?: boolean;
  className?: string;
  title?: string;
};

function SvgMeeple({
  color,
  farmer,
  className,
  title,
}: {
  color: CarcassonneColor;
  farmer: boolean;
  className?: string;
  title?: string;
}) {
  const fill = FILL[color];
  return (
    <svg
      viewBox="0 0 40 48"
      className={className}
      role="img"
      aria-label={title ?? (farmer ? 'ชาวนา' : 'มีเปิล')}
      style={farmer ? { transform: 'rotate(90deg)' } : undefined}
    >
      <ellipse cx={20} cy={44} rx={12} ry={3.5} fill="rgba(0,0,0,0.2)" />
      <path
        d="M12 28 Q10 40 14 44 H26 Q30 40 28 28 Z"
        fill={fill}
        stroke="#1a1a1a"
        strokeWidth={0.8}
      />
      <path d="M13 16 H27 L30 30 H10 Z" fill={fill} stroke="#1a1a1a" strokeWidth={0.8} />
      <path d="M10 18 Q4 22 8 28" fill="none" stroke={fill} strokeWidth={5} strokeLinecap="round" />
      <path
        d="M30 18 Q36 22 32 28"
        fill="none"
        stroke={fill}
        strokeWidth={5}
        strokeLinecap="round"
      />
      <path
        d="M10 18 Q4 22 8 28"
        fill="none"
        stroke="#1a1a1a"
        strokeWidth={1}
        strokeLinecap="round"
      />
      <path
        d="M30 18 Q36 22 32 28"
        fill="none"
        stroke="#1a1a1a"
        strokeWidth={1}
        strokeLinecap="round"
      />
      <circle cx={20} cy={10} r={8} fill={fill} stroke="#1a1a1a" strokeWidth={0.8} />
    </svg>
  );
}

export function CarcassonneMeeple({ color, farmer = false, className, title }: Props) {
  const [imgFailed, setImgFailed] = useState(false);
  const imageUrl = !imgFailed ? carcassonneMeepleImageUrl(color, farmer) : null;

  if (imageUrl) {
    return (
      <img
        src={imageUrl}
        alt={title ?? (farmer ? 'ชาวนา' : 'มีเปิล')}
        draggable={false}
        className={className}
        onError={() => setImgFailed(true)}
      />
    );
  }

  return <SvgMeeple color={color} farmer={farmer} className={className} title={title} />;
}
