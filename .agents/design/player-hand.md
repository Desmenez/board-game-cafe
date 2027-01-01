# Player hand (private) — design spec

Canonical implementation: [`packages/client/src/components/player-hand/`](../../packages/client/src/components/player-hand/).

Demo (dev only): [`/dev/player-hand`](http://localhost:5173/dev/player-hand)

## Privacy

- The server must only include hand cards in **`getPlayerView` for the owning seat** (`myHand`, `reserve`, etc.).
- `PlayerHand` renders whatever `cards` the game passes — **do not pass opponent hands**.
- When `cards.length === 0`, the dock does not render.

## Layout

- Fixed bottom dock (`player-hand-dock`), z-index `90` (below `modal-overlay` at `100`).
- `layout="fan"` (default) — cards are held in a 3D arc. Each slot gets a lean and a rise from
  [`fanGeometry.ts`](../../packages/client/src/components/player-hand/fanGeometry.ts)
  (`--ph-fan-rot`, `--ph-fan-lift`); outer cards lean outward, the centre rides highest.
- `layout="flat"` — a plain row with no lean and no card surface. Use it when the hand holds
  tokens, discs or chips rather than cards (Splendor bank, Skull coasters).
- The fan tightens its overlap to fit the dock width (`--ph-step`, measured with `cqw`) down to a
  fingertip-sized strip; past that it scrolls sideways as before
  ([ADR 0001](../../docs/adr/0001-ios-hand-scroll-pointer-events.md) still applies).
- Hover (mouse) or tap (touch): the card straightens, rises and scales to 1.14; cards to its right
  step aside. The face leans toward the cursor and a gloss highlight follows it.
- Selected cards stay raised with an accent ring. Disabled cards stay opaque but lose colour.
- Games should add bottom padding ≈ `PLAYER_HAND_DOCK_RESERVE_PX` (168) so the board is not covered.
- Per-game sizing: set `--ph-card-width` / `--ph-card-height` on `.player-hand-dock__inner`.
- **Not every game has cards.** The hand is opt-in and renders nothing for an empty hand; shared
  shell components must not reserve room for it.

## Motion

| Moment         | What happens                                                                              |
| -------------- | ----------------------------------------------------------------------------------------- |
| Draw           | Card leaves the pile face down, flies a curved path, turns over, lands at its slot's lean |
| Deal several   | Flights are staggered 70 ms apart                                                         |
| Join / leave   | Remaining cards slide to their new places (`useFanReflow`, FLIP on `translate`)           |
| Pick up (drag) | `.player-hand-drag-overlay` scales up and tilts with a long shadow                        |
| Reorder        | dnd-kit moves the slots; the held card straightens                                        |

`prefers-reduced-motion` removes the tilt, the flip and the reflow slide.

## Interaction

| Feature        | How                                                                                                                                                                    |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Select         | `onSelectToggle` + `selectedIds`                                                                                                                                       |
| Preview        | `getPreview` + double-click (opens `HandCardPreviewModal`)                                                                                                             |
| Draw animation | `drawAnimation.newlyDrawnIds` + `drawFromRef` or `drawFromRect`; helper `useNewlyDrawnCardIds`. Optional `backSrc` for the card back; the face comes from `getPreview` |
| Reorder hand   | `dragMode="reorder"` + `onReorder` — internal `DndContext`                                                                                                             |
| Play from hand | `dragMode="play"` — game wraps board in **`DndContext`**; card ids `{draggableIdPrefix}-{cardId}`                                                                      |

## Minimal example

The hand goes after `GameTable` (it is fixed to the viewport); the `dock` slot holds a spacer of
the folded hand's height. Sizing CSS and the rules around it are in
[`docs/agents/new-game.md`](../../docs/agents/new-game.md) under "A hand of cards".

```tsx
import { PlayerHand, useNewlyDrawnCardIds } from '../../components/player-hand';

const newlyDrawn = useNewlyDrawnCardIds(hand.map((c) => c.id));

return (
  <>
    <GameTable /* … */ dock={<div className="my-hand-space" />}>{/* board */}</GameTable>
    <PlayerHand
      className="my-hand"
      cards={hand}
      getCardId={(c) => c.id}
      renderCard={({ card }) => <img src={cardImage(card)} alt="" />}
      selectedIds={selected}
      onSelectToggle={toggle}
      getPreview={(c) => ({ src: cardImage(c), alt: cardLabel(c) })}
      drawAnimation={{ newlyDrawnIds: newlyDrawn, drawFromRef: deckRef }}
    />
  </>
);
```
