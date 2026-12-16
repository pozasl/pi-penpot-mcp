---
name: penpot-verified
version: "1.0.0"
category: design
tags: [penpot, design-system, components, material-design, lint]
description: >
  Verified, project-local Penpot design-system knowledge for the Penpot MCP docker
  stack in this repo. Use whenever creating, refactoring, componentizing, auditing,
  or visually verifying designs in the Penpot file served by this stack (login,
  user profile, news feed, news post pages). Triggers: "componentize", "instances",
  "z-order", "export", "M3 review", "design audit", "penpot lint", or any design
  change in this repository. Complements (does not replace) the global `penpot-mcp`
  skill, which covers connection setup and general MCP workflows.
---

# Penpot Verified Patterns (project-local)

Deep, *field-verified* knowledge for working on the Penpot file in this repo through
the local MCP stack (`penpot_mcp_client.js` → `http://localhost:4401/mcp` → plugin).
Everything here was proven against this stack; where the global `penpot-mcp` skill
disagrees, **this skill wins for this repo** (see field notes for the conflicts).

## Before any design work

1. Read `references/field-notes.md` (pitfalls by phase) — mandatory.
2. Read `references/componentization-recipe.md` when touching components/instances.
3. Read `references/m3-audit-checklist.md` when reviewing or restyling visuals.
4. Read `references/layer-ordering.md` when creating/reordering boards, instances, or mains (z-order & file-structure conventions).
4. Run the gate: `node penpot_lint.js` (writes `lint-report.md`). Treat every finding
   as a **candidate**: confirm with a per-shape or board `export_shape` before fixing.
   One known false-positive class: instance-child coordinate reads can miss the
   containing rect (e.g. a teal button reported as white-on-white); export decides.

## Core protocol (non-negotiable in this repo)

```
READ (structural query) → PLAN (state intended changes) → WRITE (small batches)
→ VERIFY (export PNG and LOOK at it) → LINT (node penpot_lint.js)
```

- Exports are the only ground truth for layering, overrides, and colors; plugin-state
  reads lag and lie. Board exports can serve cached PNGs — per-shape child exports
  bypass the cache.
- Never conclude "the change failed" or "the shape is missing" from one export:
  plugin→backend sync is batched and can take minutes or an editor reload.
- Writes can silently no-op (especially `remove()` on page-root children, some
  `setParentXY` calls, some instance overrides). Re-verify in a *separate* call;
  retry or work around (recreate the shape, neutralize it, or use a dedicated
  component instead of an override).
- Component mains stay off-canvas at x ≥ 900; instances are created in a separate
  `execute_code` call from `createComponent`.

## Tooling in this repo

| File | Purpose |
| --- | --- |
| `penpot_mcp_client.js` | CLI + requireable MCP client (`exec`, `export_shape` via curl) |
| `penpot_lint.js` | design-QA gate: touch targets, WCAG AA, type scale, rhythm, replication, strays, mains |
| `lint-report.md` | latest gate output |
| `exports/*.png` | visual verification renders |
| `AGENTS.md` | short project log of pitfalls (z-order rules, palette, component inventory) |
