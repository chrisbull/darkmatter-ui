# Source inventory

This is an extraction record, not a license grant. No code from the unverified component directory has been copied. The source column is relative to the source app’s UI directory, inspected read-only on 2026-12-19. The 34 files map to 33 `@darkmatter-ui/react` families and one editable `sidebar` block. `IconButton` draws on Button and the toolbar’s naming and tooltip behavior; it has no separate source file.

## License and change policy

- **Verify** — No per-file license notice was found. Check ownership and match any shadcn source to a specific [MIT-licensed revision](https://github.com/shadcn-ui/ui/blob/main/LICENSE.md) before reuse. Preserve the applicable notices. If rights are unclear, implement the public behavior independently.
- **Replace** — These 15 files directly import `@animate-ui/react/primitives/radix-ui`. The [Animate UI license](https://github.com/imskyleen/animate-ui/blob/main/LICENSE.md) is restricted for this use. Do not copy, depend on or bundle that implementation. Build independently with permissive primitives (Radix, MIT) and CSS. Use only verified, owned wrapper code. Sidebar must use the replacements for Sheet and Tooltip, not the original dependency chain.
- Eligible original work targets MIT, not a public release. Before reusing any source, record its revision, verified license and required notices, actual edits and test paths here. The last two columns are planned changes and checks, not evidence of shipped controls. `tests/provenance.test.js` checks the map and replacement set without a local source checkout.

## Implemented: first 13 controls and themes

Source outside the UI inventory: owned workspace patterns authorized for this extraction, inspected read-only in the source app. Private use; no separate third-party license claimed for that work. Only the following patterns were adapted, not application data, assets, fonts, imports or global rules:

- `app/theme.css` and `app/workspace.css` → `packages/react/src/styles.css`: scoped the workspace's light/dark surface, panel, text, hover, line and violet pairs. Converted compact type, toolbar sizing and menu rows to relative units; strengthened field borders, muted contrast and keyboard focus. `ThemeProvider` and portal routing are new.
- `lib/toolbar-icon.tsx` → `icon-button.tsx`: adapted the single focus target, shared label, 350 ms tooltip delay, placement and immediate unmount on blur. Uses our Button and Tooltip, not the source imports.
- `controls.tsx` implements Button, Input, Badge, Kbd and Skeleton from native elements. `avatar.tsx` composes Radix Avatar. No unverified shadcn source reused.
- Checkbox, Dialog, DropdownMenu, Popover, Tabs and Tooltip are new wrappers around the corresponding Radix packages. These replace six restricted dependencies without using any restricted source. The table below remains the original inventory, not a count of remaining work.

**Drag gestures.** Original block integrations, tested in `fixtures/next/views.spec.js`, import [dnd kit](https://github.com/clauderic/dnd-kit) `@dnd-kit/core@6.3.1` externally. The installed MIT license is reproduced in [the release inventory](docs/release.md); no upstream implementation is vendored or included in the controls archive.

**Dependency notices.** Installed packages are external imports, not bundled or vendored. Checked the pinned manifests and license files. `@radix-ui/react-{avatar,checkbox,compose-refs,dialog,dismissable-layer,dropdown-menu,focus-scope,popover,portal,primitive,tabs,tooltip}` are MIT (WorkOS). `lucide-react` is ISC (Lucide Icons and Contributors); Check and Minus also carry the Feather MIT notice (Cole Bemis). Preserve the packages' full `LICENSE` files when redistributing copies. [Package manifest](packages/react/package.json) and lockfile record versions. React and React DOM are MIT peers supplied by the host.

**Evidence.** [Public contract](tests/react-package.test.js), [packed consumer](fixtures/react/verify.mjs), [typed examples](fixtures/react/app.tsx) and [browser checks](fixtures/react/controls.spec.js) cover these families in both themes, including keyboard and focus behavior, error semantics, live system mode, SSR and reduced motion.

## Implemented: six core blocks and pane/search hooks

Inspected only the authorized, original workspace behavior in the source app (read-only, 2026-12-19). Private extraction; no third-party license asserted for that work. No private records, routes, screenshots, fonts, cookies, product actions, services, or unverified UI implementation were copied.

- `sidebar-size.ts` and `sidebar-divider.tsx` → `packages/react/src/sidebar.ts`: retained bounds, rounding, capture, motion threshold, release-to-commit, cancellation and previous-width restoration. Replaced cookies and global keyboard listeners with an opt-in local key and focused divider events. `SplitPane` shares that interaction.
- `app-shell.tsx` → `registry/blocks/sidebar.tsx`: adapted the folded groups, delayed preview dismissal and focus behavior to host-supplied destinations and a local Radix Dialog drawer. No original shadcn Sidebar or restricted Sheet source. Visibility stays in memory.
- `nav-search.tsx` → `packages/react/src/commands.ts` and `registry/blocks/command-menu.tsx`: adapted wrapped selection, local matching, pending/error state, dismissal and return focus. Use abort signals and scoped shortcuts instead of private fetches, window listeners and routing.
- `issue-list`, `issue-board`, `issue-tools`, `inbox`, `workspace`, their styles, synthetic tasks and messages are original implementations of the approved behavior. They use package controls and import Lucide icons (ISC with applicable Feather MIT notices; retain the dependency LICENSE). Next.js, Tailwind CSS and shadcn CLI are MIT dependencies for hosting or testing, not vendored block code.
- Evidence: [sizing](tests/sidebar.test.js), [dependency graph](tests/workspace.test.js), [installed workspace](fixtures/next/workspace.spec.js), [controlled example](fixtures/next/host.tsx). The source inventory below remains unchanged.

## Implemented: view-toolbar, data-table and selection controls

Read-only inspection of the same authorized source app (2026-12-19). These are owned interaction patterns for private reuse, not a third-party license grant.

- The source app’s list view → `view-toolbar`, `issue-list` and `useViewState`: adapt field grouping, quick filters, active conditions and named queries. Replace URL state, private routes and server actions with typed nested conditions, in-memory snapshots and host callbacks. Selection is never serialized into a view.
- The source app’s selection and batch-action code → `usePageSelection`, `SelectionBar` and `data-table`: intersect unique selections with eligible IDs; derive checked and mixed states before dispatch. Keep the existing delayed-reset protection and add scope-safe partial retries. No approval workflow or application data is included.
- `FilterChip`, `useBulkActions`, and table interactions are original code using the existing package controls, `usePaneResize`, native table semantics and Lucide icons (ISC with applicable Feather MIT notices). No unverified UI source. Tests: [local queries](tests/views.test.js), [registry graph](tests/workspace.test.js), [installed workflows](fixtures/next/views.spec.js).

## Implemented: record editor and inspector

- `record-composer`, `record-inspector` and `record-fields` are original implementations of the approved editing contracts, adapting the existing Darkmatter `issue-tools` status menu, pending-save guard and detail layout. `ColorSwatchPicker`, `FileDropzone` and `ActivityFeed` are new, using native browser controls, the existing package and scoped CSS. New records, activities and examples are synthetic. No source app code, restricted motion sources, uploaded assets or new dependencies. Existing React, Radix and Lucide license notices above apply.

## UI files

| Source | Target | Rights action | Planned change | Behavior to test |
| --- | --- | --- | --- | --- |
| `alert-dialog.tsx` | AlertDialog | Replace | Radix AlertDialog | Cancel restores focus |
| `alert.tsx` | Alert | Verify | Scope severity styles | Alert announcement |
| `avatar.tsx` | Avatar | Verify | Remove app-specific fallbacks | Failed image fallback |
| `badge.tsx` | Badge | Verify | Use semantic colors | Label in both themes |
| `breadcrumb.tsx` | Breadcrumb | Verify | Accept host links | Current page semantics |
| `button.tsx` | Button | Verify | Separate variants from app CSS | Native disabled state |
| `calendar.tsx` | Calendar | Verify | Isolate date and locale inputs | Keyboard date navigation |
| `card.tsx` | Card | Verify | Scope surface styles | Content composition |
| `checkbox.tsx` | Checkbox | Replace | Radix Checkbox | Mixed state and Space |
| `collapsible.tsx` | Collapsible | Replace | Radix Collapsible | Trigger toggles expansion |
| `dialog.tsx` | Dialog | Replace | Radix Dialog | Escape and focus return |
| `dropdown-menu.tsx` | DropdownMenu | Replace | Radix DropdownMenu | Arrow keys and selection |
| `empty.tsx` | Empty | Verify | Accept host content | Action is reachable |
| `input.tsx` | Input | Verify | Forward native attributes | Label and invalid state |
| `kbd.tsx` | Kbd | Verify | Scope shortcut styling | Keyboard text semantics |
| `label.tsx` | Label | Verify | Preserve field association | Label activates field |
| `pagination.tsx` | Pagination | Verify | Accept host navigation | Current and disabled pages |
| `popover.tsx` | Popover | Replace | Radix Popover | Portal theme and dismissal |
| `progress.tsx` | Progress | Replace | Radix Progress | Indeterminate value |
| `radio-group.tsx` | RadioGroup | Replace | Radix RadioGroup | Arrow key selection |
| `scroll-area.tsx` | ScrollArea | Verify | Scope scrollbar tokens | Keyboard scrolling |
| `select.tsx` | Select | Replace | Radix Select | Typeahead and confirmation |
| `separator.tsx` | Separator | Verify | Preserve orientation | Decorative versus semantic |
| `sheet.tsx` | Sheet | Replace | Radix Dialog with edge layout | Nested dismissal order |
| `sidebar.tsx` | `sidebar` | Verify | Editable block with host navigation | Resize, Escape and collapse |
| `skeleton.tsx` | Skeleton | Verify | Respect motion preferences | Reduced motion |
| `spinner.tsx` | Spinner | Verify | Separate status from decoration | Accessible loading text |
| `switch.tsx` | Switch | Replace | Radix Switch | Space toggles state |
| `table.tsx` | Table | Verify | Preserve native elements | Header associations |
| `tabs.tsx` | Tabs | Replace | Radix Tabs | Roving focus and activation |
| `textarea.tsx` | Textarea | Verify | Forward native attributes | Label and multiline entry |
| `toggle-group.tsx` | ToggleGroup | Replace | Radix ToggleGroup | Single and multiple selection |
| `toggle.tsx` | Toggle | Replace | Radix Toggle | Pressed state |
| `tooltip.tsx` | Tooltip | Replace | Radix Tooltip | Focus and Escape |

## Implemented: remaining 41 npm families

Original package code, eligible MIT target. No further private source access or copied third-party snippets. The Verify rows above remain unverified: use native elements rather than assuming a license. All Replace rows avoid restricted code. No new dependencies or bundled assets. Existing external Radix dependencies retain the notices recorded above. Behavior comes from the approved inventory, existing local controls, tokens and ADR 0002. Synthetic examples and tests: `fixtures/react/examples.tsx`, `controls.spec.js` and `inventory.mjs` in an isolated installed consumer.

- `forms.tsx`: native Label, Textarea, Select, Switch, Slider, RadioGroup; ButtonGroup, Toggle, ToggleGroup, Field, InputGroup, InputOTP and NumberInput compose native controls and the local Button/Input. `disclosure.tsx`: Pagination, Collapsible and Accordion share local button behavior.
- `display.tsx`: native Breadcrumb, Link, Card, ScrollArea, Separator, AspectRatio, Table, Typography, Alert, Empty, Spinner and Progress; original namespaced CSS.
- `choices.tsx`, `inline-edit.tsx`: Combobox, MultiSelect, IconPicker and InlineEdit reuse local controls including ColorSwatchPicker. No icon collection bundled. `dates.tsx`: Calendar, DatePicker and DateRangePicker use local Date arithmetic and the existing scoped Popover.
- `panels.tsx`, `hints.tsx`: AlertDialog, Sheet, Drawer, ContextMenu and HoverCard adapt the local Dialog, DropdownMenu and Popover wrappers. Toast uses an original live region and pausable timer.

## Local documentation catalog

The shell, MDX guides and synthetic examples are original, adapting the installed React examples and the existing standalone record and table mounts. Blocks are imported from the registry, not vendored. Docs-only dependencies `fumadocs-core` 17.0.2, `fumadocs-mdx` 16.1.5, `@types/mdx` 2.0.14, `shiki` 4.6.1 and `zod` 4.6.7 declare MIT in their installed manifests. No new React package dependencies, external assets, remote fonts or copied third-party examples.

## Optional administration

`workspace-setup`, `settings`, `members`, `audit-log`, shared `admin-ui` and `admin.css` are original implementations for this private kit (MIT target, not released). They compose the existing scoped React controls, native forms, local calendar dates and editable table. The toolbar slot, reset hook and detail row extend that table rather than copying its selection logic. The four examples use fictional local fixtures. No new third-party code, dependencies, assets or services. Coverage: [registry closure](tests/workspace.test.js), [installed admin host](fixtures/next/admin.spec.js), [catalog workflows](apps/docs/catalog.spec.js).

## Distribution review

The [13 pinned external dependencies and notices](packages/react/NOTICES.md) were compared with installed LICENSE files, including Lucide's full ISC and Feather MIT terms. React and React DOM 19.3.1 are host peers with MIT notices. See the [artifact inventory](docs/release.md) for boundaries, tests and outstanding checks. Internal extraction authority is not verified public redistribution permission. The Verify rows are not grants: retain independent implementations and do not ship unverified source. Ownership of adapted material, final terms, downstream bundles and public use still require review. This record stays out of the review copy.
