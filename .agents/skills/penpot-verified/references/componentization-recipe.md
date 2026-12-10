# Componentization recipe (proven on this file)

Turn duplicated shape blocks into library components without replication bugs.

## When to componentize

- A shape block repeats across boards/variants (2+ instances) → component.
- Single-use chrome (card backgrounds, one-off labels, separators) stays a plain
  shape (file convention: `card-bg`, `forgot-password`, `settings-button`).
- Prefer **flat** components: no nested instances (2-level override fragility).

## Steps

1. **Collect geometry from the live file** (never from memory): read the block's
   shapes (name/type/x/y/w/h/fill/fontSize/fontWeight) on one variant board.
2. **Create the component main off-canvas** (x ≥ 900): recreate every shape with
   `createRectangle`/`createText(chars)`, parent to `page.root`, position with
   `setParentXY` (parent-relative), `resize`, fills. Light palette as default.
   Keep child names identical to the on-board originals (overrides target names).
3. **Fix the main's internal z-order** in the same or next exec:
   background `sendToBack()`, texts `bringToFront()`. (createComponent can otherwise
   leave label behind rect.)
4. `penpot.library.local.createComponent([shapes])`; set `.name` explicitly
   (names are ignored by the API).
5. **Instantiate in a SEPARATE exec**: `comp.instance()` → `board.appendChild(inst)`
   → `setParentXY(inst, relX, relY)`. One instance per board/variant.
6. **Per-variant theming via fills overrides** on instance descendants found by name
   (`inst.children.find(...)`); characters only when they differ per instance.
   If an override never reaches the backend, replace it with a dedicated component
   whose main already has the value (see field notes).
7. **Center slot text with measured widths** in the main (chip/button labels).
8. **Verify**: export each board, look at the PNG; per-shape export any node whose
   override looks stale. Then `node penpot_lint.js` — the `replicated-shape` check
   flags leftover duplicates matching a component child.

## Removing old duplicates

Delete the plain originals board-by-board (`board.children.filter(...).remove()`),
verify in a separate read call, then lint for strays (`stray-root`, `replicated-shape`).

## Inventory conventions

- Mains off-canvas: news components at (900,0)/(900,200), post components at
  (900,300)/(900,400).
- Slot names are the override handles: keep them semantic (`label`, `title`,
  `content`, `like-count`, …).
