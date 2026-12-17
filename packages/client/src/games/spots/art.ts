import { imageMap } from '../../imageMap';

const TRICK_COLOR: Record<string, string> = {
  red: '#c45c4a',
  yellow: '#d4a017',
  purple: '#6b4f9a',
  blue: '#3d6ea8',
  green: '#3f8f6b',
};

export function spotsCoverUrl(): string {
  return imageMap.spots.cover;
}

export function spotsDogGreyUrl(dogId: string): string {
  return imageMap.spots.dogs.grey[dogId as keyof typeof imageMap.spots.dogs.grey] ?? '';
}

export function spotsDogBlueUrl(dogId: string): string {
  return imageMap.spots.dogs.blue[dogId as keyof typeof imageMap.spots.dogs.blue] ?? '';
}

export function spotsTrickUrl(trickId: string): string {
  return imageMap.spots.tricks[trickId as keyof typeof imageMap.spots.tricks] ?? '';
}

/**
 * Yard art by seat index (0 → yard-1 … 3 → yard-4).
 * Prefer the seat variant; onError should try `spotsYardFallbackUrl()` then the CSS stub.
 */
export function spotsYardUrl(seatIndex = 0): string {
  const variant = ((Math.max(0, seatIndex) % 4) + 1) as 1 | 2 | 3 | 4;
  const key = `yard-${variant}` as const;
  return imageMap.spots[key] || imageMap.spots.yard;
}

/** Legacy shared yard key (equals variant 1 on Cloudinary). */
export function spotsYardFallbackUrl(): string {
  return imageMap.spots.yard;
}

/**
 * onError chain for yard art: seat variant → legacy `yard` → CSS stub sibling.
 * Requires the next sibling to be the hidden stub (same pattern as spotsImgOnError).
 */
export function spotsYardImgOnError(e: { currentTarget: HTMLImageElement }): void {
  const img = e.currentTarget;
  if (img.dataset.spotsYardFallback !== '1') {
    img.dataset.spotsYardFallback = '1';
    const fallback = spotsYardFallbackUrl();
    // Only swap if we were on a numbered variant (`…/yard-2`, etc.).
    if (fallback && /\/yard-\d/.test(img.src)) {
      img.src = fallback;
      return;
    }
  }
  spotsImgOnError(e);
}

export function spotsTreatUrl(): string {
  return imageMap.spots.treat;
}

export function spotsTrickStubStyle(color: string): { background: string } {
  return { background: `linear-gradient(145deg, ${TRICK_COLOR[color] ?? '#555'}, #1a1a1a)` };
}

export function spotsDogStubStyle(scored: boolean): { background: string } {
  return {
    background: scored
      ? 'linear-gradient(160deg, #3d6ea8 0%, #1a3355 100%)'
      : 'linear-gradient(160deg, #8a8f98 0%, #3a3d44 100%)',
  };
}

/** Hide broken Cloudinary img and reveal the next sibling stub. */
export function spotsImgOnError(e: { currentTarget: HTMLImageElement }): void {
  e.currentTarget.style.display = 'none';
  const fallback = e.currentTarget.nextElementSibling as HTMLElement | null;
  if (fallback) fallback.hidden = false;
}
