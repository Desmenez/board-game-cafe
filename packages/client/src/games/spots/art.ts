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

export function spotsYardUrl(): string {
  return imageMap.spots.yard;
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
