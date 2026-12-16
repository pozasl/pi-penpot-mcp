# Layer ordering & file-structure conventions

Verified against this file (2.20.0) during the News Feed / Profile / Login /
News Post builds. Penpot has **no z-index property**: paint order is the
depth-first tree order — a parent paints before its children, and siblings
paint in array order (later index = in front). Nesting always beats sibling
order. Every convention below exists to keep that implicit order predictable.

## 1. Board (screen) child-order recipe

Keep this back-to-front order in **every** screen board, no exceptions:

1. Screen background (board root fill, or an opaque bg rect as first child)
2. Structural containers (cards, header bars) — as component instances when
   they are components, plain shapes when single-use
3. Content (text, media, stats)
4. Interactive controls (buttons, input fields)
5. Overlays (modals, dropdowns, tooltips) — none in this file yet
6. Transparent hit targets (`*-target`) **last = frontmost**, so they receive
   events without affecting paint

Never leave stray shapes parented to the page root: every shape belongs to a
board. `penpot_lint.js` `stray-root` enforces this; rectangles named like
boards at page root are the classic symptom (rectangles cannot be parents, so
`appendChild` onto them silently no-ops and children strand on the root).

## 2. Component mains are the single source of truth for stacking

- Inside a main, order children back-to-front: container rect first, then
  content, **labels/text last (frontmost)**. A label behind its rect is the
  #1 silent export bug — fix with `label.bringToFront()` / `rect.sendToBack()`
  in a *separate* exec (first call may not stick) and verify with a per-shape
  export.
- Mains live off-canvas at **x ≥ 900** on the page that uses them
  (lint `main-offcanvas`). Never rename a main with an instance suffix.
- **Never reorder inside an instance.** An instance's subtree is the main's
  subtree with overrides; if an instance needs a different stacking order,
  that is a signal to split the component or add a variant — not to fight the
  instance.
- Instance-appended shapes land **backmost**: call `bringToFront()` right
  after `appendChild`, otherwise an opaque board background covers them.

## 3. Reorder operations (verified quirks)

- Reorder with `sendToBack()` called from the frontmost desired shape down to
  the backmost. `insertChild(index, shape)` loops produce reversed or
  unreliable arrays — after any bulk reorder, re-read `parent.children` names
  (state can lag one exec) and confirm; if wrong, rebuild with sendToBack.
- `bringToFront()` inside mains/instances may not stick on the first call.
- Board-level exports can serve cached PNGs; per-shape exports of a child id
  are the ground truth after z-order changes.

## 4. Page & file structure

- One page per screen family (`Login Page`, `News Feed`, …); boards named
  `<screen> / <variant>` (light/dark). Page root holds only boards + mains.
- **Page-root order (verified convention): variant boards first in light →
  dark order, then the off-canvas mains.** Fixed 2026-12 on Login Page and
  News Post, which had drifted (mains-first / dark-first). Reorder with the
  `sendToBack()` frontmost→backmost technique; root children never overlap so
  the reorder is render-safe.
- Mains per page, off-canvas (current convention). A single shared
  "Components" page is the alternative; pick one and stay consistent — this
  file uses per-page because lint and per-board exports key off the page.
- Flat component structure (project decision): **no nested instances**.
  Instance subtree = main subtree + overrides, which keeps stacking
  predictable. Variants via overrides (`fills`, `characters`); only when an
  override path never persists (observed on the post button label) fall back
  to a dedicated component.
- Debug/iteration renders never live in the file; they go to `exports/debug/`
  (gitignored), final renders to `exports/` root (see AGENTS.md).

## 5. Naming

| Thing | Convention | Example |
|---|---|---|
| Component main | lowercase noun phrase | `news card` |
| Instance | keeps the component name | `news card` |
| Hit target | `<element>-target`, transparent | `like-target` |
| Screen board | `<screen> / <variant>` | `news / light` |
| Off-canvas main | component name, x ≥ 900 | `post composer` @ (900,400) |

## 6. Verification loop

READ children order → PLAN target order → WRITE (create/reorder in separate
execs) → VERIFY (re-read `parent.children` + export PNG and look) → LINT
(`node penpot_lint.js`). Stacking order is **not** covered by lint (only
stray-root, main-offcanvas, touch targets are); the export eye is the check.
