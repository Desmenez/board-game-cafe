export const UOD_PENDING_DRAG_ID = 'uod-pending';
export const UOD_PLACE_NEW_DROP_ID = 'uod-place-new';

export function uodPlaceColDropId(columnIndex: number): string {
  return `uod-place-col-${columnIndex}`;
}

export function parseUodPlaceColDropId(id: string): number | null {
  if (!id.startsWith('uod-place-col-')) return null;
  const n = Number(id.slice('uod-place-col-'.length));
  return Number.isInteger(n) ? n : null;
}

export function isUodPlaceNewDropId(id: string): boolean {
  return id === UOD_PLACE_NEW_DROP_ID || id.startsWith(`${UOD_PLACE_NEW_DROP_ID}-`);
}
