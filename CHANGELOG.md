# Changelog

## Unreleased

- Added Container, the 61st React control, and the equivalent `dm-container` class. Guides, copyable pages and website sections share responsive gutters and a 1240px maximum width.
- Documented the full-window shell exception and the CSS fallback for npm 0.1.0. Editable blocks remain unchanged.

## 0.1.0 — 2026-12-31

First release on npm as `@darkmatter-ui/react`.

- Added 60 React control families, scoped themes, an opt-in stylesheet and a live documentation catalog.
- Added 14 editable blocks with local direct and alias installation. The host owns copied files; compare updates with `--diff` before applying changes.
- Licensed the original work under MIT.
- Published the controls package with public access, package details and a standalone README.
- Added `pnpm release`, one command that checks and publishes the controls.
- Tested a fixture-only compatible patch, not a published version. See the [inventory and remaining checks](docs/release.md). There is no earlier version of this kit to migrate from. A 1.0.0 under this name was published and withdrawn in 2023, so that number cannot be reused.
