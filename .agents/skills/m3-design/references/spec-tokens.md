# M3 spec tokens (verified) + this file's reconciliation

Source: m3.material.io via Context7 `/websites/m3_material_io` (type scale/applying
type, color roles, state layers). Deviations column = deliberate, documented choices.

## Type scale (5 roles × 3 sizes)

| Role | Large | Medium | Small |
| --- | --- | --- | --- |
| display | 57/400 | 45/400 | 36/400 |
| headline | 32/400 | 28/400 | 24/400 |
| title | 22/400 | 16/500 | 14/500 |
| body | 16/400 | 14/400 | 12/400 |
| label | 14/500 | 12/500 | 11/500 |

(size/weight) per the official scale; line-height ratios: ~1.2× size for display/
headline/title-large, ~1.33–1.5× for body/label (m3 guidance). Weights cap at 500
for buttons/labels; headlines stay 400 (the lint flags 700+ as HIGH).

This file: login title 28/400 = headline-medium ✓; profile name 24/400 =
headline-small ✓; stat value 18/500 = **off-scale** (deviation: stat emphasis);
body/caption 13 = **off-scale** (open MEDIUM lint findings); counts 13 = off-scale.

Lint `TYPE_SCALE` = 11/12/14/16/18/20/22/24/28/32/36/44/48: a superset of the spec
(18/20/44/48 allowed as warnings-free so stat values and legacy sizes pass size
check; weights still enforced).

## Color roles (official) → this file's palette

- primary / on-primary: spec roles; file uses #0F766E + #ffffff (AA ≈5.5:1).
  Legacy #0d9488 fails AA with white (≈3.7:1) — open HIGH lint findings; migrate
  when touching those components.
- surface / surface-container-{lowest,low,,high,highest}: 5 emphasis levels,
  "surface container" = default contained role. File mapping: board bg = surface
  (#fefce8 / #1a2e35); cards = surface-container (#ffffff / #243b43); nested
  fields/chips = surface-container-high-ish (#f3f4f6 / #2e4a53).
- on-surface variants: #1a2e35 / #fefce8; muted = on-surface-variant family
  (#59636E / #9ca3af); dark accent #9ff2ea.
- Tonal pills (like/comment): container = error/secondary-container family,
  content = on-*-container. Open AA failures: #ef4444 on #fee2e2 (3.08), #3b82f6
  on #dbeafe (3.01) — contents need darker-on-lighter pairing (e.g. #b91c1c on
  #fee2e2, #1d4ed8 on #dbeafe) or lighter containers.

## State layers (verified values)

| State | Opacity |
| --- | --- |
| hover | 8% |
| focus | 10% |
| press | 10% |
| drag | 16% |
| disabled | 38% |

State layer color = the **content (on-) color** of the element; one state layer at
a time; state layer circle 40dp inside a 48dp interactive target. This file is
**flat by design** (static spec sheet): no state layers rendered; if prototyping
interactive states, apply the table above.

## Shape scale

full (pills/circles) ✓ used; extra-large 28 (cards — file news card uses 12 =
medium, deliberate); medium 12; small 8 (file fields use 8; **M3 text-field
container spec is 4dp (extra-small)** — documented deviation); 4dp extra-small.

## Elevation

Official: tonal surface elevation; post-update M3 uses dedicated surface-container
roles instead of elevation tints. File: **no elevation, flat** (deliberate for a
static spec); dark variant relies on surface-container roles, not shadows.

## Volcanic UI file (reconciliation)

Second design file (project "Volcanic Design"): same 4 pages × phone/tablet/pc.
Palette mapped onto M3 roles: surface #1C1917 (obsidian), surface-container
#292524 (basalt), primary #FB923C (lava) with on-primary #1C1917 (≈7.8:1),
on-surface #FAFAF9, muted #A8A29E, body #D6D3D1, dark accent #9A3412,
like pill #7F1D1D + count #FCA5A5, comment pill #334155 + count #CBD5E1,
separator #57534E. All text Inter (default font has no 500), weights 400/500
only. Audit pass (skill + lint) fixed three spec deltas: news-card radius 0→12
(medium), chip labels 14/400→14/500 (label-large) re-centered with measured
widths, input-field label y12→vertically centered (source carried y12; spec
says centered-in-empty-field).

Deliberate deviations (mirror the source file's shape language):
- Button heights 48/56dp (spec 40dp); button labels 16/500 (spec label-large
  14/500). Same documented deviations as the tropical file.
- Text-field container radius 8dp (spec 4dp extra-small); static empty-state
  label look (no populated mock).
- Card radii: news card 12 (medium) ✓, composer card 12 ✓, login/profile card
  28 (extra-large family) ✓. Flat elevation, no state layers (static spec).
- Like/comment pills 64×28 r14 are custom icon pills mirroring the source, not
  M3 chips (real chips: composer 84/96×32 r16 fully rounded, 14/500, 48dp
  hit-rects ✓).
- Stat value 18/500 off M3 type scale (stat-emphasis deviation; 18 is inside
  the repo lint scale).
