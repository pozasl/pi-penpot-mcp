# M3 audit checklist (this file's conventions)

Run `node penpot_lint.js` first; it automates the mechanical checks below.
Treat findings as candidates; confirm with exports before fixing.

## Automated (penpot_lint.js)

- `stray-root`: non-board shapes parented to a page root (leftovers).
- `replicated-shape`: plain shape matching a component child (name+type+w/h+fill) →
  should be an instance. Component mains (x ≥ 900) are excluded.
- `touch-target`: interactive-named shape (`btn|button|chip|link|forgot|password|settings`)
  < 48dp without a covering `*target` hit-rect.
- `contrast`: text vs smallest containing opaque rect (else board fill) < 4.5:1 (WCAG AA).
- `type-scale`: fontSize outside 11/12/14/16/18/20/22/24/28/32/36/44/48.
- `type-weight`: fontWeight 700+ (M3 caps buttons/labels at 500; headlines at 400).
- `rhythm`: vertically stacked shapes with 0–2px gap (use the 8px grid).
- `main-offcanvas`: component main with x < 900.

Known false positives: instance-child coordinate reads can miss the containing rect
(teal button reported white-on-white); instance overrides can read stale. Export decides.

## Manual review items (not automatable reliably)

- Type sizes snapped to the M3 scale (headline 28/24, title 22/16, body 16/14/12,
  label 14/11) — current file still carries 13px body/caption text (deferred).
- Button heights: M3 standard 40dp; file uses 48/56dp pills (deliberate deviation).
- Shape scale: card 28 = extra-large, news card 12 = medium, field 8 = small
  (M3 text fields spec 4dp), pills/circles = full.
- Elevation/state layers: file is flat by design (static spec).
- Vertical balance: dead space below primary actions (login) flagged earlier.
- Dark-variant theming of every reused component instance (headers, cards, pills).

## This file's palette (reference)

- News light: card #ffffff, user #1a2e35, time #6b7280, content #374151, board #fefce8
- News dark: card #243b43, user #fefce8, time #9ca3af, content #d1d5db, board #1a2e35
- Primary action: #0F766E (white label ≈5.5:1); original #0d9488 fails AA (≈3.7:1)
- Muted text light #59636E / dark #9ca3af; dark accent #9ff2ea
- Known AA failures still open (lint HIGH): pill counts #ef4444/#3b82f6 on
  #fee2e2/#dbeafe (≈3.0:1), login field labels (4.39/3.72), Share Profile teal on
  white/card, post-dark placeholder (3.72).
