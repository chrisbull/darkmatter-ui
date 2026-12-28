# Installed accessibility checks

## Automated scope

`pnpm test:next -g 'installed matrix'` runs Chromium against the packed package and copied blocks in a production Next consumer. It tests workspace, populated palette, inspector, open filters, composer, page selection and notification settings at 375, 1024 and 1440 CSS pixels in both schemes. To retain screenshots and bounding boxes, set `MATRIX_SHOTS` to an existing absolute directory outside tracked source. Compare each pair at the same width: 13 px workspace text, 44 px header, 244 px desktop sidebar, 28 px navigation rows and 32 px menu items. At narrow widths expect a drawer and full-width details. Coarse pointers use larger targets.

The matrix runs axe WCAG A/AA rules through 2.2, including target size/spacing, and reports failing selectors. It checks browser accessibility names and tree structure, keyboard focus, forced colors, reduced motion, live appearance in an open portal and emulated touch. Halving 1280 × 960 to 640 × 480 CSS pixels models the space available at 200% zoom; a 320 px pass checks the narrower palette. The full suite also covers isolated themes, nested dismissal, rejected saves, keyboard sorting, selection and both navigation modes.

These checks are not a conformance claim. Chromium emulation is not physical touch, browser zoom, manual keyboard use or a screen reader. Other browser engines, platform contrast themes and assistive technology combinations are unverified.

## Manual checks still required

Use a disposable consumer with synthetic data. Record browser and OS versions, input device, screen reader and version, route, result and any failure. No manual pass is recorded yet.

- [ ] Navigate using only Tab, Shift+Tab, arrows, Enter and Escape. Resize and collapse navigation, search, use Back, change an issue status, verify its column, read an inbox message and return. Confirm focus is visible, not obscured, and each Escape closes only the top layer.
- [ ] With a screen reader, check landmark and heading order, navigation names, current page, list and board reading order, dialog boundaries and focus return. Verify expanded, selected and disabled states are announced.
- [ ] Check form labels, required fields, errors and alerts. Reject a save and retry. Confirm draft retention and a single useful announcement of failure and success.
- [ ] Listen for search updates, no results, changed selection counts, table sorting, inbox updates and loading status. Check that stale results do not announce over newer ones.
- [ ] Use real 200% browser zoom, then a 320 CSS pixel equivalent. Check reflow, text spacing, focus visibility and access to all actions. Only wide tables and boards should scroll sideways internally. Repeat in both themes, high contrast and reduced motion.
- [ ] On touch hardware, open navigation, move through the inbox, operate filters and close details without hover. Check adjacent small controls for accidental activation.
