# Building a game — read this first

For any AI agent (Claude, ChatGPT/Codex, Gemini, Grok, Cursor) or person who is about to
**add a new game** or **redesign an existing game screen** in Board Game Cafe.

Every game screen is built from the same platform pieces, the **game kit**
(`packages/client/src/components/game-kit/`). A game owns its rules, its art and its table.
The platform owns everything around the table. Follow this document and the new game will look
and behave like the ones already rebuilt.

If another doc disagrees with this one about the in-game screen (some still describe the older
`GameShell` + `GamePlayHeader` frame), this one wins.

## 1. Hard rules

1. **Build on the game kit.** The screen is `GameTable` + `GameTopBar` + `TurnBanner`. Do not
   write your own page frame, header, leave/restart buttons, turn indicator, seat list, dialog
   or toast. Do not use `GameShell` / `GamePlayHeader` in new work.
2. **Not every game has cards.** Hand, dock, side panel, seats and actions are optional slots.
   Render them only when the game needs them. Never add a shared piece that assumes cards.
3. **Seats show player decorations.** Players equip a nameplate, title, medal and name chip.
   `SeatList` and `Standings` (with `playerId`) already render them. A custom seat panel must
   use `usePlayerDecoration(playerId)` — never a bare avatar and plain name.
4. **No history log under the seats.** Do not add a "บันทึก" event log (`EventFeed`) section.
   A log that is itself game information (an investigation record, past guesses) is fine on the
   table or in the `side` slot.
5. **One place says who acts.** `TurnBanner` in the top bar. Do not repeat "your turn" elsewhere.
6. **A turn with two or more parts shows `TurnSteps`** in the top bar (section 5). A turn with
   one action shows none.
7. **The server decides what each player may see.** `getPlayerView` must leave out other
   players' hidden information. The client never receives and hides it.
8. **UI text is Thai.** Keep existing Thai copy as it is unless a change makes it wrong. Game
   names and card names stay in their original language.
9. **Colours, type and layers come from `tokens.css`** (`--color-paper`, `--color-ink`,
   `--color-pear`, `--z-*`). No raw colour values, no new token names. See `design.md`.
10. **No game tests and no TDD for games** unless the user asks (see `AGENTS.md`).
11. **Login is optional.** A guest must be able to create a room, join and play. Never gate
    gameplay on Supabase.
12. **Ask before committing.** Commits use Conventional Commits: `feat(<game-slug>): …`.

## 2. The three packages

Use one hyphenated `gameId` everywhere (`lost-cities`). Build in this order: shared, server, client.

| Step           | Where                                                                       | What                                                                                                                       |
| -------------- | --------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Types          | `packages/shared/src/games/<slug>/types.ts`                                 | State, action union, `XxxPlayerView`, lobby option parsers. Re-export from `packages/shared/src/index.ts`.                 |
| Cover          | `packages/shared/src/platform/game-thumbnails.ts`                           | Cloudinary cover URL for the catalogue.                                                                                    |
| Engine         | `packages/server/src/games/<slug>/engine.ts`                                | A `GameDefinition` (`setup`, `onAction`, `getPlayerView`, `isGameOver`). Contract: `packages/shared/src/platform/game.ts`. |
| Register       | `packages/server/src/games/<slug>/index.ts` + `register-all.ts`             | `registerGame(myGame)` and one side-effect import.                                                                         |
| Lobby defaults | `packages/server/src/room-manager.ts` → `defaultLobbyOptionsFor`            | Only if the host sets options before the game starts.                                                                      |
| Screen         | `packages/client/src/games/<slug>/<Name>Game.tsx`                           | The play view, on the game kit.                                                                                            |
| Wire           | `packages/client/src/games/playRegistry.tsx`                                | One entry. Do not add `if/else` to `RoomPage`.                                                                             |
| Lobby options  | `packages/client/src/components/game-lobby-options/<slug>/` + `registry.ts` | Optional.                                                                                                                  |

`shared` must compile before server or client can import it (`pnpm dev` does this). Editing a
server file restarts the server and clears every in-memory room, so warn the user first if
people are playing.

Server details, lobby options and the art workflow: `.agents/skills/board-game-cafe-games/SKILL.md`
and `.agents/design/cloudinary-assets.md`.

## 3. The screen

Every play view takes the same props; `playRegistry.tsx` passes them.

```tsx
type Props = {
  gameState: MyGamePlayerView;
  myId: string;
  sendAction: (action: unknown) => void;
  onLeave: () => void; // opens the shared confirm in RoomPage
  onRestart?: () => void; // defined for the host only
};
```

Skeleton (real example: `packages/client/src/games/lost-cities/LostCitiesGame.tsx`):

```tsx
import {
  ActionBar,
  GameTable,
  GameTopBar,
  Notice,
  SeatList,
  TurnBanner,
  TurnSteps,
  type TurnBannerTone,
} from '../../components/game-kit';
import { Button } from '../../components/ui';
import { useYourTurnToast } from '../../hooks/useYourTurnToast';
import './my-game.css';

export function MyGame({ gameState: view, myId, sendAction, onLeave, onRestart }: Props) {
  const gameOver = view.phase === 'game_over';
  const myTurn = view.canAct && !gameOver;
  useYourTurnToast(myTurn, !gameOver);

  let tone: TurnBannerTone = 'other';
  let turnText: string;
  if (gameOver) {
    tone = 'waiting';
    turnText = 'เกมจบแล้ว';
  } else if (myTurn) {
    tone = 'you';
    turnText = 'ตาของคุณ — เล่นการ์ด 1 ใบ';
  } else {
    turnText = `ตาของ ${activeName}`;
  }

  return (
    <>
      <GameTable
        className="mg-page"
        topBar={
          <GameTopBar
            title="My Game"
            meta={`รอบ ${view.round}/${view.totalRounds}`}
            turn={<TurnBanner tone={tone}>{turnText}</TurnBanner>}
            steps={
              <TurnSteps
                current={gameOver ? null : view.turnStep}
                steps={[
                  { id: 'play', label: 'เล่นการ์ด' },
                  { id: 'draw', label: 'จั่ว' },
                ]}
              />
            }
            onLeave={onLeave}
            onRestart={onRestart}
          />
        }
        seats={
          <SeatList
            myId={myId}
            seats={view.players.map((p) => ({
              id: p.id,
              name: p.name,
              active: !gameOver && p.id === view.currentPlayerId,
              status: `มือ ${p.handCount}`,
              trailing: <span className="mg-score">{p.score}</span>,
            }))}
          />
        }
        notice={error ? <Notice tone="error">{error}</Notice> : undefined}
        actions={
          <ActionBar hint={hint} steady>
            <Button variant="secondary" size="lg" onClick={pass}>
              ผ่าน
            </Button>
            <Button size="lg" disabled={!picked} onClick={confirm}>
              เล่นการ์ด
            </Button>
          </ActionBar>
        }
      >
        {/* The table: board, piles, markets. The only part the game draws itself. */}
      </GameTable>

      {gameOver ? (
        <MyGameOver view={view} myId={myId} onLeave={onLeave} onRestart={onRestart} />
      ) : null}
    </>
  );
}
```

### `GameTable` slots

| Slot       | Holds                                    | Notes                                                                          |
| ---------- | ---------------------------------------- | ------------------------------------------------------------------------------ |
| `topBar`   | `GameTopBar`                             | Always.                                                                        |
| `seats`    | `SeatList` or the game's own seat panels | Rail on desktop, strip on phone.                                               |
| `children` | The table or board                       | Takes all the room left. Fit the board to it; it should not scroll on desktop. |
| `actions`  | `ActionBar`                              | Under the table, in thumb reach.                                               |
| `notice`   | `Notice`                                 | A rejected move. Floats above the actions and never moves the layout.          |
| `dock`     | A piece tray or similar                  | Optional.                                                                      |
| `side`     | Rules, scores, game information          | Optional. Panel on desktop, bottom sheet on phone. Not a history log.          |

### `GameTopBar`

- `title` — the game's name. `meta` — one short line (round, deck count, your role).
- `turn` — a `TurnBanner`. Tone `you` when the viewer must act, `other` for someone else,
  `waiting` for several people or no one. Pass `endsAtMs` when the server sets a deadline.
- `steps` — a `TurnSteps` (section 5).
- `actions` — extra controls only (rules, sound).
- `onLeave` / `onRestart` — pass them straight through. The top bar draws the **ออก** and
  **รีห้อง** buttons; `RoomPage` owns the confirm dialogs. Never call the socket for these yourself.

### `ActionBar`

`hint` is one line saying what the buttons do or why they are disabled. Buttons are `Button`
from `components/ui`, `size="lg"`, at most one primary, placed last. `tray` shows what is about
to be confirmed (picked pieces). `steady` keeps the bar's height when it has no buttons, so the
table does not jump.

## 4. Pieces to reuse

From `components/game-kit` (live demo at `/dev/kit`):

| Piece                                                  | Use it for                                                                                  |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------- |
| `GameDialog`                                           | Any in-game choice or reveal. `dismissible={false}` for forced choices.                     |
| `Standings`                                            | Ranked results. Pass `playerId` on a row to show the avatar and decorations.                |
| `Notice`                                               | A rejected move or short status.                                                            |
| `Sheet`                                                | A bottom sheet on phone.                                                                    |
| `GameCard`                                             | A card face or back when the game has no card art of its own.                               |
| `Piece`                                                | A token, cube or pawn drawn without art.                                                    |
| `CountdownChip`                                        | A server deadline outside the turn banner.                                                  |
| `fly`, `flyAnchor`, `seatAnchor`, `useFlightsOnChange` | A card or piece visibly travelling between two spots, so every player sees what a move did. |
| `usePlayerDecoration`                                  | Decorations on a custom seat panel.                                                         |

From elsewhere in `packages/client/src`:

| Piece                                                                                         | Use it for                                                                                |
| --------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `GameOverModal` (`components/game-shell`)                                                     | The end of the game: confetti plus the restart and leave buttons. Put `Standings` inside. |
| `PlayerHand` (`components/player-hand`)                                                       | A private hand of cards, docked at the bottom. Spec: `.agents/design/player-hand.md`.     |
| `useYourTurnToast` (`hooks`)                                                                  | Toast and viewport frame when the viewer must act.                                        |
| `SecretIdentityReveal`, `DeckCompositionReveal`, `GroupAcknowledgeGate`, `PlayerTargetPicker` | Hidden-role games. Spec: `.agents/design/game-play-primitives.md`.                        |
| `Button`, `Icon`, `Badge`, `Dice` (`components/ui`)                                           | All controls and icons.                                                                   |

If a piece you need is missing and a second game would use it too, add it to the game kit
(and to `/dev/kit`) instead of writing it inside one game.

### A hand of cards

Only when the game has a private hand. Use `PlayerHand`; do not write your own fan, and do not
put the hand inside the `ActionBar`.

`PlayerHand` is fixed to the bottom of the viewport, so it sits **after** `GameTable`, not in a
slot. The `dock` slot gets an empty spacer of the folded hand's height, so the table ends above
the cards:

```tsx
<>
  <GameTable /* … */ dock={showHand ? <div className="mg-hand-space" /> : undefined}>
    {/* table */}
  </GameTable>

  {showHand ? (
    <PlayerHand
      className="mg-hand"
      cards={view.myHand}
      getCardId={(c) => c.id}
      renderCard={({ card }) => <MyCardFace card={card} />}
      getPreview={(c) => ({ src: cardImage(c), alt: cardLabel(c) })}
      dockPeek
      dragMode={canPlay ? 'play' : 'reorder'}
      selectedIds={selectedId ? [selectedId] : []}
      onSelectToggle={canPlay ? onSelect : undefined}
      disabledCardIds={canPlay ? [] : view.myHand.map((c) => c.id)}
      drawAnimation={{ newlyDrawnIds: newlyDrawn, drawFromRef: deckRef }}
    />
  ) : null}
</>
```

```css
/* Card size: the hand and its spacer must use the same width and ratio. */
.mg-hand .player-hand-dock__inner {
  --ph-card-width: clamp(72px, 7.5vw, 108px);
  --ph-card-height: calc(var(--ph-card-width) * 704 / 452);
}
.mg-hand-space {
  flex: none;
  height: calc(
    clamp(72px, 7.5vw, 108px) * 704 / 452 * 0.5 + 24px + env(safe-area-inset-bottom, 0px)
  );
}
```

- Hide the hand (`showHand`) for spectators and once the game is over.
- A card can always be tapped to play; dragging is an extra, never the only way.
- Dragging onto the table needs a dnd-kit `DndContext` around both `GameTable` and `PlayerHand`.
- `useNewlyDrawnCardIds` feeds the draw animation; `useHandOrder` lets the player sort the hand.
- Exception: when the pictures are the game and choosing from the hand is all the table does in
  that step (`dixit`), lay the hand out on the table with every card whole instead of docking it.
- Full spec: `.agents/design/player-hand.md`. Working examples: `lost-cities`, `love-letter`,
  `up-or-down`.

## 5. Turn steps

When a turn, a round or the game runs through fixed parts in order, show them with `TurnSteps`
in the top bar and light the current one.

```tsx
<TurnSteps
  current={gameOver ? null : view.phase}
  steps={[
    { id: 'choose_direction', label: 'หันทิศ Assam' },
    { id: 'roll', label: 'ทอยเต๋า' },
    { id: 'place_rug', label: 'วางพรม' },
  ]}
/>
```

- Labels are two or three Thai words. Step `id`s match the server's phase or step names, so
  `current` is usually the phase itself.
- `pips` shows a small counter as dots (moves left); give `pipsLabel` for screen readers.
  `icon` shows a small picture (a die face).
- `current={null}` lights nothing (game over, or an interruption that is not one of the steps).
- Pass `label` when the steps are parts of a round or of the whole game rather than one turn:
  `ลำดับในหนึ่งรอบ`, `ช่วงของเกม`.
- Leave the strip out during role reveal and other intro phases.
- One action per turn means no strip. The turn banner already says it.

Examples: `survive-the-island/components/StiTrack.tsx` (dots and icon), `marrakech`,
`hues-and-cues` (six steps), `undercover` (several phases mapped onto one step).

## 6. Styling

- One CSS file per game, `games/<slug>/<slug>.css`, with a short class prefix of its own
  (`lc-`, `kd-`, `sti-`). Use Tailwind utilities for small one-off layout.
- Three breakpoints, the same as the kit: phone (< 48rem), tablet (48–64rem), desktop (>= 64rem).
  Check the screen at 375×812 and 1024×768 at least. No horizontal page scroll.
- Size cards and pieces to the room they have. Small on phone, larger on desktop: a big empty
  table with tiny cards is a bug.
- Game art comes from Cloudinary, folder `board-game-cafe/<gameId>/`; wire it in
  `packages/client/src/imageMap.ts` or the game's `art.ts`. See `.agents/design/cloudinary-assets.md`.
- Pieces placed on a fixed board image use a layout lab and percent positions:
  `.agents/design/board-layout-lab.md`.
- Animate `transform` and `opacity` only, and respect `prefers-reduced-motion`.
- Every control is a real `<button>` with a visible focus ring and a Thai label. Never show
  state with colour alone.

## 7. Game over

When the game ends, keep the table visible behind and show `GameOverModal` with `Standings`
inside. It draws the buttons itself: the host gets **รีห้อง** and **ออกจากห้อง**, everyone else
gets **ออกจากห้อง** and a line saying the host can restart. Do not add a second set. The turn
banner reads `เกมจบแล้ว` with tone `waiting`, and `TurnSteps` gets `current={null}`.

## 8. Before you say it is done

Run from `packages/client`:

```bash
pnpm exec tsc --noEmit -p .
```

```bash
pnpm exec eslint src/games/<slug>
```

```bash
pnpm exec prettier --check src/games/<slug>
```

Then play it: open a room with the number of players the game needs, play a full game to the
end, on a desktop and a phone-sized window. Report honestly what you played and what you did
not (player counts, options, rare prompts, touch, reduced motion).

Checklist:

- [ ] `gameId` is the same in shared, the server `id`, `playRegistry`, thumbnails and lobby options.
- [ ] `register-all.ts` imports the game.
- [ ] Screen is `GameTable` + `GameTopBar` + `TurnBanner`; no `GameShell` / `GamePlayHeader`.
- [ ] `onLeave` and `onRestart` go to `GameTopBar` and to `GameOverModal`, unchanged.
- [ ] Seats show decorations; no history log under them.
- [ ] `TurnSteps` present if a turn has two or more parts, absent otherwise.
- [ ] Other players' hidden information is not in `getPlayerView`.
- [ ] Works as a guest with no Supabase settings.
- [ ] Phone and desktop both checked; cards and board are a sensible size on each.
- [ ] No game test files added.
- [ ] `AGENTS.md` read for game-specific rules (for example One Night Ultimate Werewolf).

## 9. Reference games

| Kind of game                            | Read                                                   |
| --------------------------------------- | ------------------------------------------------------ |
| Hand of cards, drag to play             | `lost-cities`, `love-letter`                           |
| Board with pieces on fixed art          | `survive-the-island`, `marrakech`, `hey-thats-my-fish` |
| Tiles and a personal area               | `kingdomino`                                           |
| Tokens and a market, custom seat panels | `splendor`                                             |
| Dice                                    | `cant-stop`, `spots`                                   |
| Hidden roles, talk and vote             | `insider`, `undercover`, `spyfall`                     |
| Teams and clues                         | `codenames`, `wavelength`                              |
| Everyone acts at once                   | `6-nimmt`, `cup-the-crab`                              |

Games not yet on the kit still use the older frame. Do not copy them: check that a game imports
`GameTopBar` before using it as a model.
