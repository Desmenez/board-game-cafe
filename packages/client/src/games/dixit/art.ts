import { dixitCardBackImageUrl, dixitCardImageUrl, parseDixitCardId } from 'shared';

export const DIXIT_UI_TITLE = 'Dixit';

/** Hue step so neighbouring cards in a set read as different art. */
function hueForCard(num: number, setId: string): number {
  let setSalt = 0;
  for (let i = 0; i < setId.length; i += 1) setSalt += setId.charCodeAt(i);
  return (num * 47 + setSalt * 13) % 360;
}

/**
 * PLACEHOLDER face — coloured numbered card until Cloudinary public_ids land.
 * Distinct per card so art-judging still works in playtests.
 */
export function dixitPlaceholderDataUri(cardId: string): string {
  const parsed = parseDixitCardId(cardId);
  const num = parsed?.num ?? 0;
  const setId = parsed?.setId ?? '?';
  const hue = hueForCard(num, setId);
  const label = parsed ? String(num).padStart(3, '0') : cardId;
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="630" height="880" viewBox="0 0 630 880">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="hsl(${hue}, 42%, 38%)"/>
      <stop offset="100%" stop-color="hsl(${(hue + 40) % 360}, 36%, 22%)"/>
    </linearGradient>
  </defs>
  <rect width="630" height="880" rx="28" fill="url(#g)"/>
  <rect x="28" y="28" width="574" height="824" rx="18" fill="none" stroke="rgba(255,255,255,0.35)" stroke-width="4"/>
  <text x="315" y="400" text-anchor="middle" font-family="Georgia, serif" font-size="96" fill="rgba(255,255,255,0.92)">${label}</text>
  <text x="315" y="470" text-anchor="middle" font-family="system-ui, sans-serif" font-size="28" fill="rgba(255,255,255,0.7)">${setId}</text>
  <text x="315" y="780" text-anchor="middle" font-family="system-ui, sans-serif" font-size="22" fill="rgba(255,255,255,0.45)">PLACEHOLDER</text>
</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function dixitCardFaceSrc(cardId: string): string {
  return dixitCardImageUrl(cardId) ?? dixitPlaceholderDataUri(cardId);
}

export function dixitCardBackSrc(): string {
  return (
    dixitCardBackImageUrl() ??
    `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="630" height="880" viewBox="0 0 630 880">
  <rect width="630" height="880" rx="28" fill="#2a2620"/>
  <rect x="36" y="36" width="558" height="808" rx="16" fill="none" stroke="#c4a35a" stroke-width="6"/>
  <circle cx="315" cy="440" r="90" fill="none" stroke="#c4a35a" stroke-width="5"/>
  <text x="315" y="455" text-anchor="middle" font-family="Georgia, serif" font-size="42" fill="#c4a35a">D</text>
</svg>`)}`
  );
}

export function dixitCardAlt(cardId: string): string {
  const parsed = parseDixitCardId(cardId);
  if (!parsed) return 'ไพ่ Dixit';
  return `ไพ่ Dixit ${parsed.setId} หมายเลข ${parsed.num}`;
}
