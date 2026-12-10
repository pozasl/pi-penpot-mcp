---
name: m3-design
version: "1.0.0"
category: design
tags: [material-design, m3, design-tokens, typography, color, accessibility]
description: >
  Material Design 3 spec knowledge verified against m3.material.io (via Context7
  /websites/m3_material_io) and reconciled with the Penpot file in this repo and
  with penpot_lint.js. Use when applying, auditing, or arguing about M3 type,
  color, state, shape, or component geometry (buttons, text fields, cards, chips)
  in this repository. Pairs with penpot-verified (Penpot mechanics) and the lint gate.
---

# Material Design 3 (verified for this repo)

Spec data below was pulled from m3.material.io and checked against what this file
actually contains and what `node penpot_lint.js` enforces. Where the file deviates
from spec, the deviation is documented rather than hidden.

## References

- `references/spec-tokens.md` — type scale, color roles, state layers, surface
  containers, shape scale, elevation.
- `references/component-specs.md` — geometry/label/state rules for buttons, text
  fields, cards, chips; touch-target rules.

## How this skill relates to others

- `penpot-verified` (project-local): Penpot mechanics (components, z-order, sync,
  lint). Use both for any visual change.
- Global `penpot-mcp` skill `references/material-design-3-conventions.md`: **two of
  its claims are corrected here** (the global file stays untouched — it is not
  versioned):
  1. It says M3 text-field labels live "INSIDE" and never above. Verified spec:
     labels **float** — centered in the empty field, moving to the top of the
     container when the field is focused/populated (m3.material.io text-field
     guidelines). A static spec sheet may show the empty-state (inside) look, but
     the populated state is top-aligned.
  2. Its "connect the Material Design 3 Penpot library" recipe assumes a connected
     MD3 library; **this file has none**, so components are hand-built flat
     components (see penpot-verified recipe) following the specs here.

## Audit loop

1. `node penpot_lint.js` → candidate findings.
2. Confirm each candidate with `export_shape` (board + per-shape).
3. Fix against the specs in the references; record deliberate deviations in
   `references/spec-tokens.md`'s deviation table instead of "fixing" them.
4. Re-export, re-lint, update `lint-report.md`.
