# Food Planner design: "Cookbook"

Picked by Felix on 2026-12-08 from three directions, replacing the first-build look.

## Feel
A printed recipe on warm paper, read from across the kitchen.

## Decided rules
- **Type:** Fraunces for headings, big numbers and timers; Figtree for everything else.
- **Colour:** warm paper background, dark brown ink, tomato red for the main action and the current tab.
  Green only means "cheaper" or "done". Shop colours only name a shop.
- **Structure:** ruled lines, not boxes. A 2px ink rule for what matters (timers, totals, a shop heading).
- **Buttons:** pills. One filled red button per screen at most where possible.
- **Navigation:** tabs at the bottom. No header while cooking.
- Light and dark both follow the phone.

## Where the values live
`app/src/styles.css`, as variables at the top. This app does not use the DesignSystem tokens.
Fonts load from Google Fonts; offline, a system serif and sans are used.
