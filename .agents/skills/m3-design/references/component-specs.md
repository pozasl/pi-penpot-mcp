# M3 component specs (verified) vs this file

Source: m3.material.io component specs/guidelines via Context7
`/websites/m3_material_io`. "File" = current state of the Penpot design.

## Buttons

- Filled: container = primary, content = on-primary, label-large (14/500),
  **fully rounded** corners; state layer = on-primary color at 8/10/10%.
- Standard height 40dp; file uses 48dp (post/share) and 56dp (login pills) —
  deliberate deviation for a 400px-wide spec sheet; lint does not enforce height.
- File post button: #0F766E + white 16/500 (label size deviates from label-large
  14/500; acceptable, documented).
- Share/outlined variants: stroke = primary, content = primary → **AA fails on
  white** (#0d9488 3.74:1, open HIGH lint); use #0F766E stroke+text.

## Text fields

- Container height **56dp**, target 56dp; horizontal padding 16dp; supporting
  text/counter top padding 4dp. File login fields: 320×56 ✓.
- **Label floats**: centered in the empty field, moves to the top of the container
  when focused/populated (verified guideline). File shows the empty-state look
  (label inside, acting as placeholder) — acceptable static representation; a
  populated-state mock would move the label to the top edge.
- Outlined variant: rounded corners on **all** sides; filled variant: rounded top,
  square bottom. File fields: filled-style container (#f3f4f6 / #2e4a53) with 8dp
  radius all corners — spec container radius is 4dp (extra-small); documented
  deviation (8dp matches the file's shape language).
- Label color must clear 4.5:1 on the container: #6b7280 on #f3f4f6 = 4.39 (open
  HIGH), #9ca3af on #2e4a53 = 3.72 (open HIGH) → move to #59636E / #b8c4c8 family.

## Cards

- Contained area = surface-container role against surface; file: white / #243b43
  cards on #fefce8 / #1a2e35 boards ✓ role-correct.
- Shape: file news card 12dp = medium ✓; composer card 12 ✓; login card 16–28
  family ✓. No elevation (flat, deliberate).

## Chips

- Height **32dp**, fully rounded, label-large 14/500. File composer chips: 84/96×32
  r16 ✓ height; touch target <48dp with no hit-rect = open MEDIUM lint (add
  `*target` rects as done on login/profile/news elsewhere).
- Filter/suggestion chips spec height 32dp ✓ same.

## Touch & interaction targets

- Interactive target **48dp**; state-layer circle 40dp inside it. File: hit-rects
  (`forgot-target`, `settings-target`, `notif-target`) 48dp ✓ on login/profile/
  news; news pill buttons 64×32 and composer chips lack hit-rects (open MEDIUM).

## Reconciliation rule

When spec and file disagree: if the deviation is intentional (flat, 56dp buttons,
8dp field radius), record it in `spec-tokens.md`'s deviations and move on; if it
breaks accessibility (contrast, touch targets) or the lint flags it HIGH, fix the
file to spec.
