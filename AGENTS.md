# Penpot MCP - Z-Order & Element Placement

> Deep, verified design-system knowledge lives in the project-local skill
> `.agents/skills/penpot-verified/` (field notes, componentization recipe, M3 audit
> checklist). This file stays the short project log. Design-QA gate: `node penpot_lint.js`.

## Key Concepts

When working with Penpot design elements via the plugin API, understanding z-order and placement is critical for correct visual layering.

### Z-Order Determination

Z-order in Penpot is determined by **two factors**:

1. **Nesting (Parent-Child Hierarchy)**
   - Child shapes always render on top of their parent
   - If element A is a child of element B, A appears above B regardless of array order
   - Use nesting for elements that should be visually contained within others

2. **Order Within Same Parent (Sibling Order)**
   - For sibling elements (children of the same parent), position in the `children` array determines z-order
   - **Earlier index = Behind**
   - **Later index = In front**
   - Add background shapes first, foreground shapes later

### Practical Rules

- **To place element IN FRONT of existing element**: Add it AFTER that element in the parent's children array (higher index)
- **To place element BEHIND existing element**: Add it BEFORE that element in the parent's children array (lower index)
- **To ensure element always appears above another**: Make it a child of that element (nesting)

### API Methods for Z-Order Control

After creation, use these methods to adjust z-order:
- `bringToFront()` - Move to end of children array (topmost)
- `sendToBack()` - Move to beginning of children array (bottommost)
- `bringForward()` - Move one step forward in array
- `sendBackward()` - Move one step backward in array
- `setParentIndex(index)` - Set precise position in children array

### Example: Header Title Over Header Background

When adding a text title that should appear on top of a header rectangle:

```javascript
// Option 1: Add as sibling after the header (same parent)
const header = findHeader();
const title = penpot.createText("Title");
header.parent.insertChild(header.parent.children.indexOf(header) + 1, title);

// Option 2: Make title a child of header (nesting)
const header = findHeader();
const title = penpot.createText("Title");
header.appendChild(title);
penpotUtils.setParentXY(title, x, y); // Position relative to header
```

### Common Mistake

Adding an element with `appendChild()` assumes it will appear on top of all siblings. This is true only if no other elements are added after it. For precise control, use `insertChild()` at the correct index or explicitly call `bringToFront()` after creation.

### Verified Pitfalls (Penpot MCP / plugin API)

- **Rectangles cannot be parents**: `board.appendChild(title)` where the target is a `rectangle` silently does nothing (the shape stays with the old parent). Only boards/frames/groups can contain children. Verify `shape.parent.name` after reparenting.
- **`insertChild(index, shape)` reordering is unreliable**: looping `insertChild(i, shape)` over a desired back-to-front order produced the exact reverse array. After any bulk reorder, read back `parent.children` names and verify; if wrong, rebuild with `sendToBack()` called from the frontmost desired shape down to the backmost (this reliably yields the desired array).
- **Text color lives in `fills`**, not in a `textColor` property (`shape.fills[0].fillColor`).
- **Always export and look at the result** after layout/z-order changes: the MCP `export_shape` tool + reading the PNG is the only way to confirm layering, because sibling order bugs are invisible in geometry queries.
- **State reads can lag one `execute_code` call**: properties read in the same exec that mutated them (or even the next one) may return pre-mutation values, making z-order debugging misleading. Re-read in a separate call, or trust the export.
- **Component instances accept overrides** on descendants (`characters`, `fills`) and on the instance root; `penpot.library.local.createComponent([shape])` promotes an existing board to a component, and `component.instance()` + `board.appendChild(instance)` places an instance inside a variant board. (`instance()` lives on the LibraryComponent from `penpot.library.local.components.find(...)`, not on the shape.)
- **Do not instantiate in the same `execute_code` call as `createComponent`**: instances created mid-sync get corrupted overrides (characters overrides silently don't render in exports while the plugin state reports them as set). Create the component in one call, instantiate in a later one; if overrides render stale, delete and re-instantiate.
- **Component root boards carry a default white fill**: for container-style components (header/info/stat wrappers) clear it with `root.fills = []`, otherwise white panels/corner slivers show through on dark variants.
- **Instances appended to a board land backmost**: if the board has an opaque background rect, call `bringToFront()` on the instances or they render behind it.
- **Rectangle corner radius is `borderRadius`** (with per-corner `borderRadiusTopLeft` etc.), NOT `radius` — reading `.radius` returns `undefined`, so copied shapes silently lose their rounding.
- **`bringToFront()` inside component mains/instances may not stick on the first call** (children can end up label-behind-rect, hiding text in exports). After instantiating, re-apply `label.bringToFront()` / `rect.sendToBack()` in a separate exec and verify via export. This also applies to mains built with `createComponent([rect, text])`: the label can end up behind the rect regardless of creation order — fix the z-order in the main before instantiating.
- **Page boards must be created with `penpot.createBoard()`**, not a renamed `createRectangle()`: rectangles cannot be parents (see above), so every `appendChild` silently no-ops and the children stay stranded on the page root (`createRectangle`/`createText` insert into the CURRENT page root at creation time). Stray rectangles named like boards at page root are the symptom; clean them and rebuild with `createBoard()`.
- **Center text in chips/buttons with measured widths, not guessed x**: once layout settles, `label.x = chip.x + (chip.width - label.width) / 2` (same for y). Guessed offsets left chip labels ~16-18px left of center; fixing it in the component main centers every instance at once.
- **Text auto-sizing is asynchronous**: after `createText`, setting `characters`, or `resize()`, call `penpot.waitForLayoutUpdate()` BEFORE reading `width`/`height` (a fresh text can read back 1×1 or stale bounds); `resize()` sets `growType` to `"fixed"`, so set it back to `"auto-width"`/`"auto-height"` when automatic sizing is wanted. (Context7 `/penpot/penpot`, MCP initial_instructions.md.)
- **Component overrides have no dedicated API**: instances are plain shapes; assigning `characters`/`fills` on their descendants IS the override mechanism (Context7 `/penpot/penpot`). If an override never reaches the backend despite repeated attempts, prefer a dedicated component whose main already carries the wanted text/fill over fighting the override sync.
- **`penpot.createText()` with no argument can return `null`** (some sessions): always pass the initial string, e.g. `penpot.createText("Post")`. Likewise `penpot.createPage(name)` and `createComponent([shapes])` IGNORE name arguments (you get "Page 1" / "Component 1") — set `.name` explicitly right after.
- **Match stroke/fill fidelity from the original design**: exporting is the only check that catches invisible-on-same-color fills (e.g. white share button on white card) — query `strokes` too when rebuilding button components.
- **`penpot.createText("x")` can yield empty 1×1 text** in some sessions (constructor arg dropped): always set `.characters` explicitly and verify `width`/`height` before trusting the shape.
- **`setParentXY(shape, x, y)` is PARENT-RELATIVE**: for a board at (450,0) pass 40, not 490. For instance descendants it can silently no-op — use absolute `.x`/`.y` assignment there.
- **Plugin→backend sync is delayed/batched, not broken**: newly created shapes (`createText`, `createRectangle`, `component.instance()`) may be absent from `export_shape` (which renders the last saved file) for minutes and can only flush on an editor reload/save. NEVER delete or recreate a shape just because it is missing from one export — confirm with a per-shape export by child id, and re-check after a reload.
- **Board-level `export_shape` can return a cached PNG** for shape ids exported before: freshly added children stay invisible in board renders even when they exist in the file. Per-shape exports of a child id bypass the cache and are the ground truth.
- **`penpotUtils.getPages()` returns non-live descriptors**: `openPage(descriptor)` is a no-op and `.root` stays `undefined`. Use `penpotUtils.getPageByName(name)` and `penpot.openPage(page)` before touching `page.root`; a page created via `createPage` has no root until the editor registers it (reload the editor tab if it stays unreachable).
- **Instance overrides (fills/characters on descendants) sync slower than board exports**: an override verified in plugin state may still be missing from the next board PNG. Confirm with a per-shape export of the overridden node id, wait ~6-8s, then re-export the board before concluding the override was lost.
- **`shape.remove()` silently no-ops on page-root children** (shapes parented to `page.root`, not a board): reparent into a board with `appendChild` first, then remove. Verify with a separate read call.
- **The plugin has NO auto-reconnect** (`ws.onclose` just nulls the socket; reconnect is the manual "Connect to MCP server" button). If the WS drops, ask the user to reload the Penpot tab and reconnect.
- **MCP HTTP endpoint keeps the SSE stream open** after responding: plain `curl` hangs. Use `--max-time` and pipe through `head`, and expect files written inside the `penpot-penpot-mcp-1` container (copy out with `docker cp`).
- **MCP server and Penpot editor versions must match**: a server built from a newer penpot tag than the running editor (e.g. develop=2.20 vs editor 2.19) closes the plugin WebSocket ~10s after connect with code 1008 "Connection initialization timed out" and every `execute_code` fails with "No Penpot sessions are connected". Pin the Dockerfile clone tag and the compose image defaults together (currently 2.19.3), and hard-reload the editor after a plugin rebuild (cached plugin bundles keep the old handshake).

## Design backups

Two layers, see `backups/README.md`: tracked milestone `.penpot` exports in
`backups/` (produced manually from the UI — export is browser-side only, no
backend RPC) at verified milestones, plus `pg_dump` to `/tmp` before upgrades
or destructive ops (never committed). When a milestone is verified (lint
clean + baselines refreshed), remind the user to export a `.penpot`.

## Exports folder conventions

- `exports/` root = **tracked visual baselines**: final per-board renders only, named `<page>-<variant>.png` (login/news/profile/post × light/dark). Update a baseline when that page's design changes; commit the refresh.
- `exports/debug/` = **intermediate iteration renders and per-shape probes** (`*-before`, `*-fixed`, `-v2/-v3`, probes): local only, gitignored via `.gitignore`. Never commit these.
- Workflow: export iterations to `exports/debug/`, look at them, and promote the verified current-state render to the root baseline with the canonical name.
- `exports/volcanic/` = baselines for the second design file ("Volcanic UI" in project "Volcanic Design"): 4 pages × 3 formats, named `<page>-<format>.png` (login/news/profile/post × phone/tablet/pc). Update and commit the refresh when that design changes; intermediates still go to `exports/debug/`.
- Per-shape probes bypass the board-export cache (see pitfalls above); board renders may be cached, so don't trust a board PNG alone after edits.
- `lint-report.md` (repo root) is tracked: regenerate with `node penpot_lint.js` after design changes and commit the refresh alongside the affected baselines.
