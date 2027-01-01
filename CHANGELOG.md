# Changelog

## 0.2.0 (unreleased)

- Added MetricCard, SortableHeader and TimeSeriesChart. Select a metric, compare readings with the pointer or keyboard, switch to a table and sort columns.

- Added Container and 42 shell, page, navigation and feedback components. AppShell adapts the page to its own scroll area. Standalone pages keep a 1240px maximum.
- Rebuilt Sidebar and Workspace on shared components. Update their source, ViewToolbar and the stylesheet together with the package. Existing public props remain available.
- Added six registry items including app-starter, the shared darkmatter.md rules, a dependency-free check command and guides with rendered examples.

## 0.1.0 — 2026-12-31

First release on npm as `@darkmatter-ui/react`.

- Added 60 React control families, scoped themes, an opt-in stylesheet and a live documentation catalog.
- Added 14 editable blocks with local direct and alias installation. The host owns copied files; compare updates with `--diff` before applying changes.
- Licensed the original work under MIT.
- Published the controls package with public access, package details and a standalone README.
- Added `pnpm release`, one command that checks and publishes the controls.
- Tested a fixture-only compatible patch, not a published version. See the [inventory and remaining checks](docs/release.md). There is no earlier version of this kit to migrate from. A 1.0.0 under this name was published and withdrawn in 2023, so that number cannot be reused.
