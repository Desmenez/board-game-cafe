# Board Game Cafe — Charcoal Design System

Design system for the public pages (home, catalogue, lobby, profile, history), the shared room
shell and the in-game kit. Adopted 2026-12-31; it replaces the earlier Midnight (navy + amber) identity.

## Direction

- **Reference:** a streaming-service browse page — full-bleed billboard, shelves of covers. Structure only; logo, colour and type are our own.
- **Theme:** Charcoal — a warm, near-neutral dark, so game cover art is the most colourful thing on screen.
- **Accent:** one brass yellow, used rarely: the brand mark, room codes, "your turn", badges, focus.
- **Audience:** friends opening and joining lightweight multiplayer board-game sessions, mostly in Thai, often on a phone.

Game art carries the visual interest. Avoid glass panels, gradients on text or buttons, decorative
glow, and illustration unrelated to a game.

## Structure

- `/` — **billboard + shelves**. `SiteNav` floats over a featured game's cover; the billboard holds the
  game name, description, "สร้างห้อง", "ดูอันดับ" and the join-by-code form. Below it, `BrowseRow`
  shelves scroll sideways: saved rooms, most played, two-player, six-plus, all games. Shelves are
  derived from catalogue data (`minPlayers`, `maxPlayers`, `playCount`); there are no invented categories.
- `/games` — the same `GameTile` in a wrapping grid, with search.
- `/room/:code` — split lobby over the game's cover: players and invitation on the main rail, options and actions on the side rail.
- `/profile`, `/history` — `SiteNav` bar on top, existing split layouts below.
- `/admin` — tabular spec sheet.
- Active games use the shared gameplay shell and the game kit. A game owns artwork, board geometry,
  secrecy rules and rule-specific motion — not page chrome, phase hierarchy, player selection, waiting,
  history or game-over patterns. Not every game has cards: hand, card and piece components are opt-in.

Site pages are full-width with a fluid gutter (`--site-gutter`). Desktop structure begins at `60rem`;
compact two-column changes may begin at `40rem`.

## Implementation ownership

- `tokens.css` is the single source for colour, type, spacing, radius, motion and layer values.
- `packages/client/src/components/site/` — `SiteNav`, `BrandMark`, `BrowseRow`, `GameTile` and `site.css`
  (navigation, billboard, shelves, tiles). Site pages compose these.
- `packages/client/src/components/ui/Icon.tsx` — the only place icons come from (see Icons).
- `packages/client/tailwind.config.cjs` maps utilities such as `bg-paper-2`, `text-ink-2`, `border-rule`,
  `font-display`, `rounded-card` to the tokens. Use them for page-local layout and states.
- `home-night.css` still holds shared component skins (buttons, inputs, dialogs, lobby, toasts). Its
  home-page sections for the old layout are unused and can be deleted.
- Shared gameplay modules live under `components/game-kit`, `components/game-shell`,
  `components/player-choice`, `components/player-roster` and `components/secret-identity`.
- Game CSS is for board geometry, artwork crops, card flips and other mechanics only.

## Theme

Use role tokens; do not add raw colour values to components or route styles.

Older role names used across game CSS (`--accent`, `--bg-card`, `--text-primary`, `--border-subtle`,
`--bg-elevated`, …) are aliases of these tokens, declared once at `:root` in
`packages/client/src/index.css`, so a token change re-themes every game. New code uses the tokens
below or their Tailwind names.

- `paper` is the page background; `paper-2` the working surface; `paper-3` raised or interactive; `paper-4` hover/selected.
- `ink` is primary text; `ink-2` secondary text.
- `rule` and `rule-2` are structural borders. Prefer surface steps over borders for grouping.
- `action` / `action-ink` fill the primary button (light ink on dark). This keeps the accent rare.
- `pear` is the accent (the token keeps its old name so existing code works); `accent-ink` is text on it.
- `scrim`, `scrim-clear` and `veil` are for text over cover art.
- `error` and `success` are semantic only.

## Typography

- **Display and body:** Anuphan 400–700. One family with native Thai and Latin glyphs, so Thai
  headings no longer fall back to a second font.
- **Codes, counts, labels:** Space Mono 400/700 (falls back to Anuphan for Thai).
- Titles use tight tracking and sentence case; headings are never italic. Thai labels are not
  letter-spaced or forced to uppercase.
- Room codes and operational counts use the mono face.

## Icons

All icons come from `<Icon name="…" />` (`components/ui/Icon.tsx`). Call sites do not import an icon
library directly.

- **Animated** (`react-useanimations`, MIT, no dependencies) where that set has a real match:
  navigation arrows, copy, loading, sign in/out, trash, menu, edit, users, star, heart.
- **Static** (`lucide-react`) for everything it does not cover — mostly game-themed glyphs (trophy,
  crown, dice, gamepad, door) — and for search, bell and volume.
- Both sets share the Feather stroke style. With `prefers-reduced-motion`, every icon renders static.
- Coverage when adopted: of 78 lucide icons in use, 47 have a direct animated match, 8 an approximate
  one, 23 none. Game code still imports `lucide-react` directly; move a call site to `Icon` when it is touched.

## Components

### Navigation

`SiteNav` — brand mark, two or three text links, actions on the right. `overlay` floats on the
billboard; `bar` sits in flow. On phones the wordmark text and the "home" link drop; the mark links home.

### Buttons

- Primary: light `action` fill, dark text, `radius-button` (8px). One per group.
- Secondary: `paper-3`, hairline rule. Over cover art use `btn-veil` (translucent).
- Accent (`btn-accent`): brass fill — only for joining a room by code and "your turn" actions.
- Danger: dark surface, error border and text.
- Minimum target height `2.75rem`. Hover moves up `1px`; active down `1px`. Disabled never moves.

### Fields

Inputs use `paper-3`, a structural border and `radius-input`. Focus is a visible `2px` outline with
offset, never animated in. Placeholder and hint text use `ink-2`.

### Covers, tiles and shelves

`GameTile` is a 3:4 cover with the name and player count beneath. Hover or focus reveals "สร้างห้อง";
on touch the whole cover is the button. `BrowseRow` scrolls natively with snap; arrow buttons appear
only for fine pointers. Tiles never scale on hover.

### Cards and panels

Opaque, not blurred. One surface per functional group; do not nest cards. Group with surface steps
and spacing rather than stacked shadows.

### Dialogs

Opaque `paper-2` surface over a dark overlay. Destructive actions keep explicit confirmation.

### Gameplay

- Kit (`components/game-kit`): `GameTable`, `GameTopBar`, `TurnBanner`, `CountdownChip`, `ActionBar`,
  `SeatList`, `EventFeed`, `Standings`, `Notice`, `Sheet`, `GameDialog`, `GameCard`, `Piece`. Demo at `/dev/kit`.
- New and redesigned games use the kit frame (`GameTable` + `GameTopBar`, with `TurnSteps` for multi-part turns); see `docs/agents/new-game.md`. `GameShell` and `GamePlayHeader` remain only in games not yet moved.
- `PlayerChoiceGrid`, `PlayerRosterStrip`, `GameWaitingState`, `GameDecisionActions`,
  `GameHistoryDisclosure`, `SecretIdentityReveal` and `GameOverModal` keep their roles.

### Player identity and avatar

- A player profile consists of a validated display name and a versioned avatar recipe (DiceBear Micah).
  Generated SVG is never sent over the socket or stored in room state.
- `PlayerAvatar` is the image primitive; `PlayerIdentity` the avatar-plus-name row. `AvatarEditor` owns
  the editor. Profile choices persist globally and per room; the server validates allowlists.
- Avatar artwork may use its own image palette. Surrounding UI uses the tokens.

### Data table

The admin table is a true table at desktop sizes. Below `40rem`, each row becomes a labelled record card.

## Motion

- Motion communicates press, hover, copy success, loading and connection state only.
- Animate `transform`, `opacity` or colour; never layout properties. No overshoot easing on UI state.
- Durations: `120ms`, `220ms`, `420ms`. Nothing auto-rotates; the billboard changes only when the user picks.
- Reduced motion removes transforms, shortens transitions and makes icons static.

## Accessibility

- Maintain at least WCAG AA text contrast, including text over cover art (use the scrim tokens).
- Preserve visible keyboard focus on every interactive element.
- Never rely on colour alone for online/offline, host, error or destructive state.
- Game tiles are real buttons with a label naming the game.
- Preserve One Night Ultimate Werewolf secrecy: shared UI must not expose whether roles are held by
  seated players or exist only in the centre.

## Exports

### CSS source (`tokens.css`)

`tokens.css` at the repo root is the source of truth; this is a copy for reference.

```css
/* Hallmark · shared tokens · theme: Charcoal (studied-DNA: streaming billboard + rows, user reference 2026-12-31) */
:root {
  color-scheme: dark;
  --color-paper: oklch(14.5% 0.006 70);
  --color-paper-2: oklch(19% 0.008 70);
  --color-paper-3: oklch(24% 0.01 70);
  --color-paper-4: oklch(30% 0.012 70);
  --color-ink: oklch(96% 0.01 85);
  --color-ink-2: oklch(76% 0.012 80);
  --color-muted: var(--color-ink-2);
  --color-neutral: var(--color-paper-4);
  --color-rule: oklch(32% 0.012 70);
  --color-rule-2: oklch(45% 0.014 70);
  /* The one accent. The name "pear" is kept so existing code keeps working. */
  --color-pear: oklch(86% 0.16 95);
  --color-pear-deep: oklch(70% 0.15 90);
  --color-cyan: var(--color-paper-4);
  --color-coral: var(--color-pear);
  --color-lavender: var(--color-paper-3);
  --color-focus: oklch(90% 0.16 98);
  --color-focus-inverse: oklch(19% 0.008 70);
  --color-accent-ink: oklch(20% 0.03 110);
  /* Primary action fill: the light ink, so the accent stays rare (turn, room code, badges). */
  --color-action: var(--color-ink);
  --color-action-hover: oklch(86% 0.012 85);
  --color-action-ink: var(--color-paper);
  --color-error: oklch(70% 0.18 25);
  --color-success: oklch(78% 0.15 150);
  --color-paper-overlay: oklch(17% 0.007 70 / 0.96);
  --color-scrim: oklch(14.5% 0.006 70 / 0.82);
  --color-scrim-clear: oklch(14.5% 0.006 70 / 0);
  --color-veil: oklch(80% 0.01 85 / 0.24);
  --color-shadow: oklch(5% 0.005 70 / 0.62);
  --color-shadow-soft: oklch(5% 0.005 70 / 0.34);
  --color-bloom: oklch(86% 0.16 95 / 0.04);
  --color-bloom-clear: oklch(86% 0.16 95 / 0);
  --color-table: oklch(22% 0.012 70);
  --color-table-deep: oklch(16% 0.008 70);
  --color-card-back: oklch(58% 0.1 85);
  --color-die: oklch(92% 0.015 85);

  --font-display: 'Anuphan', 'Noto Sans Thai', sans-serif;
  --font-body: 'Anuphan', 'Noto Sans Thai', sans-serif;
  --font-label: 'Space Mono', 'Anuphan', monospace;
  --font-outlier: var(--font-label);

  --space-3xs: 0.125rem;
  --space-2xs: 0.25rem;
  --space-xs: 0.5rem;
  --space-sm: 0.75rem;
  --space-md: 1rem;
  --space-lg: 1.5rem;
  --space-xl: 2.5rem;
  --space-2xl: 4rem;
  --space-3xl: 6rem;
  --space-4xl: 8rem;
  --space-5xl: 12rem;

  --text-xs: 0.75rem;
  --text-sm: 0.875rem;
  --text-base: 1rem;
  --text-md: 1.25rem;
  --text-lg: 1.5625rem;
  --text-xl: 1.953rem;
  --text-2xl: 2.441rem;
  --text-display: clamp(2.75rem, 6vw + 0.5rem, 6rem);

  --ease-out: cubic-bezier(0.16, 1, 0.3, 1);
  --ease-in: cubic-bezier(0.7, 0, 0.84, 0);
  --ease-in-out: cubic-bezier(0.65, 0, 0.35, 1);
  --dur-micro: 120ms;
  --dur-short: 220ms;
  --dur-long: 420ms;

  --radius-input: 0.5rem;
  --radius-card: 0.625rem;
  --radius-button: 0.5rem;
  --radius-pill: 999px;
  --rule-medium: 2px;
  --rule-hairline: 1px;
  --shadow-card: 0 0.75rem 2rem var(--color-shadow-soft);
  --shadow-raised: 0 1rem 2.5rem var(--color-shadow);

  /* Layers, lowest to highest. Game CSS stays below --z-dock; anything that must
   * cover the game uses one of these names instead of a new number. */
  --z-rail: 40;
  --z-dock: 90;
  --z-dialog: 100;
  --z-flight: 120;
  --z-drag: 300;
  --z-toast: 9999;
  --z-game-over: 10200;
  --z-effects: 10500;
  --z-preview: 11050;
}
```
