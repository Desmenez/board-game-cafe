# Game play UI — design spec

> **Superseded for the in-game frame.** New and redesigned games are built on the game kit
> (`GameTable` + `GameTopBar` + `TurnBanner`), not `GameShell` + `GamePlayHeader`. Read
> [`docs/agents/new-game.md`](../../docs/agents/new-game.md) first. This page still applies to
> `GameOverModal`, `GameCardActionModal`, dialog chrome and games not yet moved to the kit.

Canonical implementation: `packages/client/src/components/game-shell/`.

## Root shell

Every in-game view **must** wrap content in `<GameShell>`.

- Applies `page app-night-page game-shell` + inner content column — same as Codenames (`cn-page`), Flip7, etc.
- Optional `className` for game-specific spacing only (e.g. `ctc-page`).
- **Do not** set `min-height: 100dvh`, full-viewport padding, or `background: linear-gradient(...)` on the game root.
- Page chrome follows the **Charcoal** system in `design.md`. Tokens live in `tokens.css` (`--color-paper`, `--color-ink`, `--color-pear`, …). The older role names (`--accent`, `--bg-card`, `--text-primary`, `--bg-elevated`, …) are aliases declared at `:root` in `index.css` and resolve to the same tokens everywhere, including portaled dialogs. **New code uses the Tailwind names (`bg-paper-2`, `text-ink`, `border-rule`) or `--color-*`; do not add new role names or raw colour values.** Icons come from `<Icon name="…" />` in `components/ui` (see `design.md` § Icons).
- Dev labs (`/dev/*`) must also use `app-night-page` (see [board-layout-lab.md](board-layout-lab.md)).

## Header

Use `<GamePlayHeader>` for the top bar on every phase (including game over).

| Slot                    | Purpose                                                        |
| ----------------------- | -------------------------------------------------------------- |
| `title`                 | Game name — top-left, `1.35rem` via `.game-play-header__title` |
| `subtitle`              | Meta line (round, score, turn) — optional                      |
| `trailing`              | Turn pills, phase banners — optional                           |
| `onLeave` / `onRestart` | Session controls (right side)                                  |

**Copy**

- In-play leave: `leaveLabel="short"` → **ออก**
- Game over / full header: `leaveLabel="full"` → **ออกจากห้อง**
- Restart (host only): **รีห้อง** — only when `onRestart` is passed from RoomPage

Do not build a custom header row with one-off leave buttons.

## Game over modal (required for new games)

When `phase === 'game_over'` (or equivalent), show **`<GameOverModal>`** — fixed overlay, confetti loop, and action buttons.

```tsx
import { GameOverModal } from '../../components/game-shell';
import { startGameOverCelebrationLoop } from '../../utils/winCelebration';

// Optional themed confetti:
// startCelebration={startCupTheCrabWinCelebrationLoop}

<GameOverModal
  titleId="my-game-over-title"
  panelClassName="my-game-over-modal" // game CSS tweaks
  onLeave={onLeave}
  onRestart={onRestart}
>
  <h2 id="my-game-over-title">…</h2>
  {/* leaderboard / summary — top to bottom */}
</GameOverModal>;
```

- Put **`id={titleId}`** on the main heading inside `children`.
- Game-specific layout CSS in `games/<slug>/*.css` (e.g. `.my-game-over-modal`, rows).
- Default confetti: `startGameOverCelebrationLoop()`; override via `startCelebration` for palette.
- Still wrap the page in **`GameShell`** + **`GamePlayHeader`** (`leaveLabel="full"`).

`GameOverModal` includes **`GameOverActions`** — do not add a second copy.

## Card action modal (required for card-driven prompts)

When a game needs a **declare / target / reveal / tuck / guess** overlay that centers on a playing card, use **`<GameCardActionModal>`** from `components/game-shell`.

Canonical layout (Love Letter / Salem select-modal):

1. **Hero** — large card art (`~6.5rem` wide) + title + hint + optional meta + `PlayerIdentity` actors
2. **Body** — pickers / target list / grids (`children`)
3. **Footer** — confirm / cancel / wait copy

```tsx
import { GameCardActionModal } from '../../components/game-shell';
import { PlayerIdentity } from '../../components/player-avatar';

<GameCardActionModal
  open
  onOpenChange={setOpen}
  titleId="my-declare-title"
  title="ประกาศการ์ด"
  description="เลือกเลขและเครื่องเทศ (อาจบลัฟได้)"
  cardSrc={faceUrl}
  cardAlt="…"
  cardAspectRatio="331 / 514" // match your card art
  actors={<PlayerIdentity playerId={myId} name={myName} avatarSize={36} />}
  footer={<Button type="button">ยืนยัน</Button>}
>
  {/* chips / targets / pick grid */}
</GameCardActionModal>;
```

**Do not** invent a compact `Dialog` with a tiny side card, a bare `fixed inset-0` box, or title-only modals for card actions. Reference implementations: `love-letter/components/LoveLetterTargetModal.tsx`, `salem-1692/components/Salem1692StocksSkipModal.tsx`, `spicy/components/SpicyDeclareModal.tsx`.

**Dialog chrome:** `Dialog` portals to `document.body`. Colours are themed at `:root`, so portaled content is always themed. Keep **`room-night-dialog`** on the panel and **`room-night-dialog-overlay`** on the overlay for the shared panel border, radius and surface (`GameCardActionModal` and `GameOverModal` already do).

**Layers:** use the named `--z-*` scale in `tokens.css` (`--z-dock`, `--z-dialog`, `--z-toast`, …) for anything that must sit above the game. Game CSS stays below `--z-dock`.

## Game over actions

`GameOverActions` is used inside `GameOverModal`. For legacy screens without the modal, use it directly.

- Host: **รีห้อง** + **ออกจากห้อง**
- Non-host: **รอหัวห้องกด «รีห้อง»** + **ออกจากห้อง**
- `layout="stacked"` (default) or `inline` for compact footers

Leave/restart confirm modals stay in `RoomPage` — games only call callbacks.

## Content panels

- Use global `.card` for major sections (board, hand, scores).
- Use `Button`, `Badge`, etc. from `components/ui`.
- **Tailwind first:** style new UI with Tailwind utilities on the component (`className` + `cn()`). Prefer this over adding rules to `games/<slug>/*.css`.
- Co-located `games/<slug>/*.css` is for cases Tailwind fits poorly — complex keyframes, percent overlays on printed board art, layout-lab hit targets, or shared pseudo-elements. Style **components inside** the shell, not the page backdrop.

## Minimal example

```tsx
import { GameShell, GamePlayHeader, GameOverActions } from '../../components/game-shell';

export function MyGame({ gameState, onLeave, onRestart }: Props) {
  if (gameState.phase === 'game_over') {
    return (
      <GameShell className="my-page">
        <GamePlayHeader title="My Game" onLeave={onLeave} onRestart={onRestart} leaveLabel="full" />
        <MyGameOverModal
          gameState={gameState}
          myId={myId}
          onLeave={onLeave}
          onRestart={onRestart}
        />
      </GameShell>
    );
  }

  return (
    <GameShell className="my-page">
      <GamePlayHeader
        title="My Game"
        subtitle={<span>รอบ {gameState.round}</span>}
        onLeave={onLeave}
        onRestart={onRestart}
      />
      <section className="card">{/* board */}</section>
    </GameShell>
  );
}
```

## Reference games

| Pattern                 | File                                                                                  |
| ----------------------- | ------------------------------------------------------------------------------------- |
| Shared shell (new)      | `cup-the-crab/CupTheCrabGame.tsx`                                                     |
| Header + custom turn UI | `codenames/CodenamesGame.tsx` (migrate to `GamePlayHeader` when touched)              |
| Session + game over     | `codenames/CodenamesGame.tsx` → `CodenamesGameOverActions` (prefer `GameOverActions`) |

## Migrating older games

All play views under `packages/client/src/games/` use `GameShell` + `GamePlayHeader`. **New games** must use the same shell from day one.
