# Verified field notes (this repo's Penpot MCP stack)

All items below were reproduced and proven during design work on this file.
"Verify" = confirmed via structural read and/or PNG export.

## Pages & boards

- **Page boards must be `penpot.createBoard()`**. A renamed `createRectangle()` is not
  a parent: every `appendChild` silently no-ops and children stay on the page root
  (creators insert into the CURRENT page root at creation time). Stray rectangles
  named like boards at page root = this happened. `shape.remove()` also no-ops on
  page-root children: reparent into a board first, then remove.
- **`penpot.createPage(name)` ignores the name** → "Page 1"; set `.name` explicitly.
  A page created via the API has no `root` until the editor registers it; if
  `page.root` stays undefined after `openPage`, ask for an editor reload.
- **`penpotUtils.getPages()` returns non-live descriptors**: `openPage(descriptor)`
  is a no-op and `.root` stays undefined. Use `penpotUtils.getPageByName(name)` +
  `penpot.openPage(page)` before touching `.root`.
- **`penpotUtils.setParentXY(shape, x, y)` is PARENT-RELATIVE.** For a board at
  (450,0) pass 40, not 490. Passing board-absolute coords silently misplaces the
  shape by the board offset (happened twice to hit-rects). It can also no-op:
  re-read in a separate call; if wrong, delete + recreate instead.
- `width`/`height` are read-only → `resize(w, h)`. Rectangle corner radius is
  `borderRadius` (not `radius`, which reads `undefined`).

## Text

- **`penpot.createText()` with no argument can return `null`** — always pass the
  initial string: `penpot.createText("Post")`. Then set `.characters`, `.fontSize`,
  `.fontWeight`, `.fills` explicitly; check `width`/`height` after
  `penpot.waitForLayoutUpdate()` (auto-sizing is async; fresh texts read 1×1).
- `resize()` on text sets `growType: "fixed"` — set back to `"auto-width"`/`"auto-height"`.
- Text color lives in `fills[0].fillColor`; there is no `textColor`.
- **Center text in chips/buttons with measured widths**: after layout settles,
  `label.x = chip.x + (chip.width - label.width) / 2` (same for y). Guessed x
  offsets leave labels visibly off-center; fix in the component main so all
  instances inherit.

## Z-order

- Rectangles cannot be parents (`appendChild` no-ops); verify `shape.parent.name`.
- Children array: index 0 = backmost, last = frontmost. `bringToFront()` appends to
  the end (frontmost); `sendToBack()` moves to index 0.
- **`insertChild(index, shape)` bulk reorder is unreliable** (produced exact reverse).
  Rebuild order with `sendToBack()` called frontmost→backmost, then read back.
- Instances appended to a board land **backmost**; if an opaque background overlaps
  them, `bringToFront()` — or design so they don't overlap.
- `bringToFront()` may not stick on first call inside component mains/instances
  (label-behind-rect hides text in exports). Re-apply in a separate exec; for
  `createComponent([rect, text])` mains the label can end up behind the rect
  regardless of creation order — fix the main's order before instantiating.

## Components & instances

- `instance()` lives on the LibraryComponent from
  `penpot.library.local.components.find(...)`; `component.instance()` returns a Shape.
- **`createComponent` ignores names** → "Component 1"; set `.name` after.
- **Do not instantiate in the same `execute_code` call as `createComponent`** —
  mid-sync instances get corrupted overrides.
- Component root boards carry a default white fill: clear with `root.fills = []` for
  container-style components, or white slivers show on dark variants.
- **Overrides have no dedicated API**: assigning `characters`/`fills` on instance
  descendants IS the mechanism (Context7 `/penpot/penpot`). They sync slower than
  board exports: confirm with a per-shape export of the node id, wait ~6-8s,
  re-export the board, before concluding an override was lost.
- **Some override paths never persist in this stack** (observed: `characters` on a
  `profile button` instance label). Robust fallback: create a dedicated component
  whose main already carries the wanted text/fill, so instances need no overrides.
- `shape.remove()` can no-op on specific stubborn nodes (observed: a junk text
  inside a nested board). Fallback: neutralize it (on-scale weight/size, move off
  the board bounds) and let the lint exemption rules ignore off-board shapes.
- **Strays on the page root are the usual side effect of an aborted `execute_code`
  ** (a shape created before the throw stays parented to `page.root`). Clean with
  `penpot.root.children.find(c => c.name === ...)` → `appendChild` into a board →
  `remove()`; reference equality `s.parent === penpot.root` fails (proxies), so
  never search strays that way.

## Building component mains (verified on the Volcanic build)

- **Board-first recipe**: `createComponent([shapes])` computes the main bbox from
  PRE-layout text sizes, and `resize()` on the main afterwards **scales its
  children**. So: `createBoard()` → resize/position the board → `appendChild`
  children with absolute coords → rename children on `mainInstance()` →
  `createComponent([board])` → set `.name`. Never resize a main after appending.
- **Font weights**: the file default font offers 200/300/400/600/700/900 — no 500.
  For M3 medium text set `fontFamily = "Inter"` (Inter has 500) on every text node
  BEFORE measuring/centering, and keep weights ≤500 (lint treats 700+ as HIGH).
- **Hit-rects must cover RENDERED text width, not source width**: font substitution
  changes metrics (Inter "Forgot password?" renders 119px vs the source font's
  112px). Build, run `penpot_lint.js`, then widen `*target` rects to the measured
  overflow (here 112→128) and re-lint to 0.
- **`characters` overrides on instance descendants DO persist and render** (news
  card user/time/content/counts, stat value/caption, login "Password"). Use them
  for per-instance content; the old non-persistence note applies only to some
  nodes — if an override visibly doesn't render after ~8s, fall back to a
  dedicated component whose main carries the wanted text.
- **Per-instance geometry overrides are also first-class**: resizing a header
  instance per board works, but `constraintsHorizontal = "right"` does NOT follow
  a resized instance — pin right-aligned children (icons) by absolute `.x`
  per instance.
- **Recompute content insets per board, never reuse the phone layout**: a 320dp
  field/button inside a 360dp card sits at rel-20, but inside a 400dp tablet/pc
  card the centered inset is rel-40 — copying phone offsets left every item 20px
  off-center (caught visually on login tablet/pc; lint can't see centering).
  Compute `inset = (card.width - content.width) / 2` per board and verify by export.

## Verification & sync

- **Plugin→backend sync is delayed/batched**: created shapes can be absent from
  exports for minutes and flush on editor reload/save. Never delete/recreate just
  because one export misses them; per-shape export by child id is ground truth.
- **Board-level `export_shape` can return cached PNGs** for previously exported ids;
  per-shape child exports bypass the cache.
- State reads lag one call; re-read separately or trust the export.
- **`openPage` activation lags a call too**: `penpot.openPage(...)` reports the
  PREVIOUS page as active for ~1s. Mutations land on the newly-opened page anyway,
  but a rename/`fills` write issued in the SAME exec as `openPage` can fail with
  "Cannot modify a page that is not currently active". Sleep ~1-2s between
  `openPage` and the first mutation.
- **z-order calls can no-op silently when the target page isn't the active page**:
  `sendToBack()`/`bringToFront()` return success but change nothing if the page
  containing the shape was never opened (only property writes like `name`/`fills`
  raise the explicit error). Always `openPage` + wait before reordering, and verify
  by re-reading `parent.children`.
- The plugin has NO auto-reconnect (`ws.onclose` nulls the socket); reconnect is the
  manual "Connect to MCP server" button. WS drops → ask for editor reload + reconnect.
- MCP HTTP keeps the SSE stream open: curl needs `--max-time` + `head`; export files
  land inside `penpot-penpot-mcp-1` → `docker cp` them out.
