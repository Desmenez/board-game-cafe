import {
  QUORIDOR_SIZE,
  QUORIDOR_WALL_SIZE,
  type QuoridorCoord,
  type QuoridorSeat,
  type QuoridorWall,
} from 'shared';

/**
 * Map logical square → view square so the viewer's start edge sits at the bottom.
 *
 * bottom: identity
 * left:   (r,c) → (n-c, r)
 * top:    (r,c) → (n-r, n-c)
 * right:  (r,c) → (c, n-r)
 */
export function quoridorToViewCoord(pos: QuoridorCoord, viewerSeat: QuoridorSeat): QuoridorCoord {
  const n = QUORIDOR_SIZE - 1;
  switch (viewerSeat) {
    case 'bottom':
      return pos;
    case 'left':
      return { r: n - pos.c, c: pos.r };
    case 'top':
      return { r: n - pos.r, c: n - pos.c };
    case 'right':
      return { r: pos.c, c: n - pos.r };
  }
}

export function quoridorFromViewCoord(
  view: QuoridorCoord,
  viewerSeat: QuoridorSeat,
): QuoridorCoord {
  const n = QUORIDOR_SIZE - 1;
  switch (viewerSeat) {
    case 'bottom':
      return view;
    case 'left':
      return { r: view.c, c: n - view.r };
    case 'top':
      return { r: n - view.r, c: n - view.c };
    case 'right':
      return { r: n - view.c, c: view.r };
  }
}

/**
 * Wall anchors follow the same seat transform as squares (orientation flips on 90°).
 *
 * left:  H(wr,wc) → V(nw-wc, wr); V(wr,wc) → H(nw-wc, wr)
 * right: H(wr,wc) → V(wr, nw-wc); V(wr,wc) → H(wr, nw-wc)
 * top:   (wr,wc) → (nw-wr, nw-wc), orientation unchanged
 */
export function quoridorToViewWall(wall: QuoridorWall, viewerSeat: QuoridorSeat): QuoridorWall {
  const nw = QUORIDOR_WALL_SIZE - 1;
  switch (viewerSeat) {
    case 'bottom':
      return wall;
    case 'top':
      return {
        r: nw - wall.r,
        c: nw - wall.c,
        orientation: wall.orientation,
      };
    case 'left':
      return {
        r: nw - wall.c,
        c: wall.r,
        orientation: wall.orientation === 'H' ? 'V' : 'H',
      };
    case 'right':
      return {
        r: wall.r,
        c: nw - wall.c,
        orientation: wall.orientation === 'H' ? 'V' : 'H',
      };
  }
}

export function quoridorFromViewWall(wall: QuoridorWall, viewerSeat: QuoridorSeat): QuoridorWall {
  const nw = QUORIDOR_WALL_SIZE - 1;
  switch (viewerSeat) {
    case 'bottom':
      return wall;
    case 'top':
      return {
        r: nw - wall.r,
        c: nw - wall.c,
        orientation: wall.orientation,
      };
    case 'left':
      // Inverse: V(vr,vc) ← H(vc, nw-vr); H(vr,vc) ← V(vc, nw-vr)
      return {
        r: wall.c,
        c: nw - wall.r,
        orientation: wall.orientation === 'H' ? 'V' : 'H',
      };
    case 'right':
      // Self-inverse on the c-flip + orientation flip.
      return {
        r: wall.r,
        c: nw - wall.c,
        orientation: wall.orientation === 'H' ? 'V' : 'H',
      };
  }
}
