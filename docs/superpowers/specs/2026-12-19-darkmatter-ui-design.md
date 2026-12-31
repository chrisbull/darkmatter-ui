# Darkmatter UI · v1 design specification

19 December 2026 · Approved for private build · Project: `darkmatter-ui`

**First-use test:** A developer installs one workspace block, imports one stylesheet and renders `<Workspace />`. They can immediately resize the sidebar, find an issue with the keyboard, change its status and see the change on the board. They can replace the example navigation without forking the controls. No account, API key or database is needed.

**Decided:** Open-source, Linear-inspired React UI drawn from our original app components. Use the `@darkmatter-ui` npm scope and hybrid delivery. **Approved for the private build:** the release boundary, behaviors and acceptance checks below. This document approves no publication.

## Problem and solution

A generic button kit doesn't capture what makes a dense application feel like Linear. Navigation, overlays, type, spacing, selection and keyboard behavior need to work together. Copying a private application into each new product would couple them to its records, routing, integrations and licensing constraints.

Darkmatter gives developers the working interface without the business logic. Each app can keep its own layout while receiving shared fixes through normal dependency upgrades. Use Linear as a reference for interaction and visual rhythm, Circle as a reference for composition, and original names, artwork and example content throughout.

## Approaches

| Approach | Benefit | Trade-off |
| --- | --- | --- |
| Package only | Central fixes | App layouts become a large configuration API or require forks. |
| Copy all source | Complete editing freedom | Each app must merge every control fix. |
| **Hybrid — selected** | Upgrade common controls; edit larger blocks locally | Test both installation paths and document their compatibility. |

One owner for each piece of code. The npm package owns shared behavior, controls and theme tokens. The registry owns layout source, app-specific composition and examples. The documentation site consumes both; it never maintains a second implementation.

## User stories and v1 scope

### 1. As a developer, I can use the controls without adopting the whole workspace.

One public package, **`@darkmatter-ui/react`**. Proposed v1: **61 component families** (51 foundations and 10 product controls) plus `ThemeProvider`. The **14 editable registry blocks** are separate. Target signed-in SaaS and admin work, not marketing pages. Variants, compound parts, providers and hooks do not inflate the count. The original 13 remain the first milestone: Button, IconButton, Input, Checkbox, Avatar, Badge, Kbd, Skeleton, Tooltip, DropdownMenu, Popover, Dialog and Tabs.

#### Component inventory

Read left to right: extract the existing work before filling gaps. The middle column keeps our own wrappers and behavior where rights permit but replaces the restricted dependency. The last column names missing families, not instructions to rebuild their underlying primitives.

| Purpose | Adapt existing work (19) | Replace motion dependency (15) | Add or compose (17) |
| --- | --- | --- | --- |
| Actions | Button, IconButton | Toggle, ToggleGroup | ButtonGroup |
| Text and forms | Input, Label, Textarea | — | Field, InputGroup, InputOTP, NumberInput |
| Selection | — | Checkbox, RadioGroup, Select, Switch | Combobox, Slider |
| Dates | Calendar | — | DatePicker |
| Navigation | Breadcrumb, Pagination | Tabs | Link |
| Layout | Card, ScrollArea, Separator | Collapsible | Accordion, AspectRatio, Container |
| Data display | Avatar, Badge, Kbd, Table | — | Typography |
| Feedback | Alert, Empty, Skeleton, Spinner | Progress | Toast |
| Menus and hints | — | DropdownMenu, Popover, Tooltip | ContextMenu, HoverCard |
| Dialogs and panels | — | AlertDialog, Dialog, Sheet | Drawer |

**Source mapping.** The table covers the first 51 families. Of 34 existing UI files, 33 map to npm families and the remaining Sidebar maps to the editable `sidebar` block. IconButton adapts the existing toolbar's accessible naming and tooltip behavior alongside Button; it is not a separate existing UI file. The 17 additions and the product controls below have no dedicated file in that inventory. Check the existing pipeline's grouped rows, saved views, filters and batch selection, the sidebar divider and the inbox before introducing new code.

**How the additions should work**

- **Actions and inputs:** ButtonGroup labels related actions without changing their individual behavior. Field connects label, help and validation text to one control. InputGroup supports leading and trailing content without breaking focus. InputOTP supports full-code paste and autofill using one accessible value. NumberInput supports optional bounds, step, empty values and keyboard increments.
- **Choosing values:** Combobox filters options, announces results and supports keyboard selection, clearing and no matches. Slider exposes a labeled value, bounds and keyboard steps. DatePicker composes Calendar and Popover for a single date, with clear, disabled dates and locale-aware display. Calendar is the inline day grid, not an event scheduler.
- **Layout and text:** Accordion groups Collapsible sections, with single or multiple expansion. AspectRatio preserves space for media. Link retains native anchor semantics. Typography applies the shared type scale without changing heading hierarchy or styling the rest of the page.
- **Overlays:** ContextMenu supports right-click and keyboard invocation. HoverCard opens on hover or focus; essential information must also be reachable without hover. Sheet is a side panel; Drawer is a bottom panel for narrow screens. Share Dialog's focus management, labeling and dismissal behavior rather than maintaining separate modal engines.
- **Feedback:** Toast announces transient results without stealing focus, supports dismissal and pauses its timer on focus or hover. Use persistent Alert for information the user must act on.

**Comparison basis (19 Dec 2026).** Reviewed [shadcn/ui](https://ui.shadcn.com/docs/components), [Mantine](https://github.com/mantinedev/mantine/tree/master/packages/%40mantine/core/src/components), [Chakra UI](https://chakra-ui.com/docs/components/concepts/overview), [HeroUI](https://heroui.com/en/docs/react/components) and [Material UI](https://mui.com/material-ui/all-components/). Prioritize recurring interaction patterns that fit dense workspaces, not every catalog entry. For example, all five cover accordions, sliders and searchable selection (Combobox or Autocomplete). Count equivalent concepts once: PinInput becomes InputOTP, Snackbar becomes Toast and Divider becomes Separator. Reuse shared behavior rather than copying other libraries' source.

Install the package and import `@darkmatter-ui/react/styles.css` once. Controls work in React 19 without Next.js, Tailwind configuration or a mandatory provider. Use TypeScript, ESM, declaration files and tree-shakable exports. React and React DOM are peers. Preserve client boundaries for interactive modules; avoid browser APIs during server rendering. Do not bundle React, add a global reset or style unrelated HTML.

Support typed props, refs, native attributes and class names where meaningful. Stateful controls accept controlled or uncontrolled values. Icon-only controls require accessible names. Use Radix for accessible behavior, Lucide for icons and CSS for motion. Export typed hooks for sidebar sizing and command selection so copied layouts can receive behavior fixes without replacing their markup. No separate tokens, CLI or icons package in v1.

#### SaaS and admin controls (10 additional npm families)

The most important gap is continuity: select several rows, open the command palette and act on exactly those rows. Likewise, changing a filter should not require rebuilding it when switching from list to board. Give the npm package shared selection and view-state hooks; keep field definitions, actions, permissions and page layout in the host or editable blocks.

| Family | Reusable behavior |
| --- | --- |
| MultiSelect | Search, select multiple stable IDs, remove tokens by keyboard and announce remaining selections. Reuse Combobox filtering. An optional create action returns to the picker without losing earlier choices. |
| InlineEdit | Switch a displayed value into an editor. Save explicitly or with Enter on a single line, Escape to revert. Keep attempted text and show the error on failed save. |
| FilterChip | A field, operator and value with separate edit and remove actions. After removal, focus the adjacent chip or Add filter. |
| SelectionBar | Floating selected count, contextual actions and Clear. Announce changes without stealing focus or covering the last row. |
| SplitPane | Two independently scrolling regions, labeled keyboard-resizable divider, min sizes, reset and one-pane fallback. Share resizing mechanics with navigation. |
| ColorSwatchPicker | Named palette with a visible checkmark and keyboard navigation. Do not require color perception or a full color editor. |
| IconPicker | Searchable, grouped grid of host-provided icons or emoji with names, keyboard navigation, clear and an optional swatch picker. |
| DateRangePicker | Compose Calendar for start/end, inclusive local calendar days, presets, validation and clear. Never silently shift a day through UTC conversion. |
| FileDropzone | Native file chooser plus optional drop, size/type feedback, removable files and host-reported progress, failure and retry. No upload service or automatic transfer. |
| ActivityFeed | Ordered events with actor, time, action, target, optional change details and a load-more control. Host supplies safe display values. |

Use one property picker recipe for status, priority, person, project, milestone and label. Vary icons, tone, shortcuts, search and selection mode, not the implementation. Use a removable filter chip for a condition, not a static Badge. Keep the existing Table semantic and lightweight; the editable `data-table` owns the interactive resource list.

### 2. As an app builder, I can install and change one block or the whole workspace.

Fourteen editable **shadcn registry entries**. Each installs with its declared dependencies and has a mount example. Only the assembled workspace must run without props. Keep the first six as the core experience; the next four supply reusable record tools, and the final four are optional app screens. Do not pull admin screens into the workspace by default.

| Entry | What the developer receives |
| --- | --- |
| `sidebar` | Grouped navigation, workspace switcher, team menus, counts, active item, collapse, resize, floating preview and a More menu with per-item visibility preferences. |
| `command-menu` | Keyboard palette scoped to the current selection, plus a full results layout with type filters for finding records. Share one search provider. |
| `issue-list` | Compact grouped rows, collapsible counts, per-row actions, child rows, inline child creation, bulk selection and details. |
| `issue-board` | Same records and actions in ordered status columns with counts, compact property chips and per-column creation. |
| `inbox` | SplitPane with selectable messages, unread indicators, mark-read and archive actions, reader slot and distinct empty states. |
| `workspace` | Composes the five preceding entries with header, view switch, theme selector, record tools and replaceable synthetic sample data. |
| `view-toolbar` | Search, quick filters, nested AND/OR filter builder, active chips, Display options and named personal or shared views. |
| `data-table` | Configurable resource table with sort, paging, column visibility, ordering, resizing, row menus, selection and bulk action slots. Reuses `view-toolbar`. |
| `record-composer` | Compact and expanded create/edit dialog with title, description, property pickers, attachments, overflow actions, Save draft and Create another. |
| `record-inspector` | Non-modal right pane with editable properties, related records, child items, activity, progress summary and a slot for a host chart. |
| `workspace-setup` | First-run form with workspace name, prefixed URL slug, optional region, inline validation and a next-action empty state. |
| `settings` | Searchable settings navigation, grouped preference rows, descriptions, values and controls. Examples cover notification preferences, label management and grouped workflow statuses. |
| `members` | Member directory built on `data-table`, role and status filters, invitation form, pending invitations, role changes and confirmed suspension. |
| `audit-log` | Read-only `data-table` with event type, actor, date range, target and expandable before/after details. Show only host-supplied, redacted fields. |

The workspace opens on List. A narrow sidebar sits beside a single inset content panel. The header holds the current location, view switch and contextual actions. Details open from the right. No decorative dashboard above the work.

**Consumer contract.** The default workspace uses local in-memory state and fictional issues, people and messages. Refresh resets sample data. A controlled alternative accepts navigation items, records, statuses, selected IDs, filters and callbacks for navigation, selection, status changes and retry. The host owns persistence and routing; blocks never import an app router, authentication actions or private services. Demo state is isolated from the controlled path. A host can supply a custom detail renderer or intercept the open action instead of showing the built-in panel.

**Data model.** Each issue requires a stable string ID, title and status ID. Description, assignee, priority and labels are optional. The host supplies ordered statuses with stable IDs, display labels and accessible tones. Board columns follow this order, including empty columns. Unknown statuses remain visible in an Unmapped group. Custom fields use render slots or edits to the copied source. No workflow engine. Inbox items have an ID, subject and body with optional sender and timestamp.

**Installation.** Target initialized Next.js 16 App Router projects with TypeScript and Tailwind 4 for the blocks. Document a direct item URL and the optional `@darkmatter-ui` shadcn alias. The npm organization does not register a shadcn namespace. Configure the alias explicitly in `components.json`; do not assume a public listing. Generate versioned JSON from authored block source. Resolve nested dependencies for both install methods, including without the alias on direct URL installs. Use compatible npm version ranges. The list and board share one installed detail/status implementation. Keep generated files under a dedicated component namespace, respect configured aliases, require no page replacement and never silently overwrite customized files. Show the CSS import and mounting step separately.

#### What the Linear screens changed

Reviewed 56 local dark-theme screenshots. Numbers identify reference frames, not public assets. The visible states informed these proposals; keyboard behavior, persistence and server contracts are design choices, not observations from static images.

| Frames | Visible pattern | Decision for the kit |
| --- | --- | --- |
| 01–11, 14, 22 | Workspace setup and menus, sparse empty states with a next action, connection prompts and template galleries | Use `workspace-setup`, sidebar menus and documented Empty, Card and Dialog recipes. No integration backend. |
| 12–13, 15–21 | Project editor, milestone date, icon palette, dense table, success toast, overview with properties alongside content | Reuse one composer and inspector. Show milestone and icon examples without requiring projects. |
| 23–32 | Small and expanded editor, property chips, nested label creation with scope and color, overflow commands | Keep the same draft and return focus to the originating property after a nested edit. |
| 33–39, 47 | List and board beside an inspector, display options, cascading filter menus, applied filters and a named view with scope | Separate **Filter** (which records) from **Display** (how they appear); share both across layouts. |
| 40–46 | Inline child creation, relationship submenu, breakdown panel, highlighted rows, floating selection bar, scoped palette and separate search results | Share action definitions and selection across the bar, context menu and palette. Keep search and commands distinct. |
| 48–54 | Settings navigation replaces app navigation, grouped rows, labels table, workflow editor, split inbox, More menu, floating assistant and sidebar customization | Restore the prior screen on Back. Offer an optional utility-panel slot, not an AI dependency. |
| 55–56 | Progress chart beside project details and a separate horizontal timeline | Provide summary counts, text equivalent and chart slot now. Defer an interactive timeline. |

**Admin research beyond the frames.** [shadcn's data table](https://ui.shadcn.com/docs/components/radix/data-table) and [React-admin's DataTable](https://github.com/marmelab/react-admin/blob/master/docs/DataTable.md) distinguish table markup from row operations, selection and configurable columns. [Saved queries](https://marmelab.com/react-admin/FilteringTutorial.html), [Linear filters](https://linear.app/docs/filters) and [display options](https://linear.app/docs/display-options) inform view state. [Members and roles](https://linear.app/docs/members-roles) and the [audit log](https://linear.app/docs/audit-log) justify dedicated admin examples. Actor and date controls are proposed extensions to the audit UI, not claims about the screenshots.

#### Shared behavior across SaaS and admin screens

- **Views:** A named view stores scope, filter groups, sort, layout, grouping and visible properties, never selected IDs. Support adding, editing and removing conditions, clearing all and resetting display defaults. Show a live preview before saving. Default to personal; offer workspace scope only when allowed. Keep edits separate until saved. In the demo use memory; a host can store views per workspace and user. Lists support grouping by field or none; boards use ordered status columns. Retain list-only options when switching back.
- **Tables and selection:** Accept columns, stable row IDs and either local rows or a controlled page with total and query-change callback. Never sort only the loaded page in server mode. Use sortable headers with announced direction and keyboard alternatives for resizing and reordering. Select all means eligible rows on the current page only. Clear selection on page, query, workspace or permission changes; preserve visible IDs on list/board switches. Show the exact affected count, confirm destructive actions, keep failed rows selected after partial success and offer retry. Export is a host action, not a data service.
- **Editing:** The list and board reuse `view-toolbar`, `record-composer` and `record-inspector`. A nested picker or dialog closes before its parent. Preserve draft text and selections across resizing, expansion and failed saves. Create another resets only after success. Optional parent IDs and typed links support child, related, blocked-by and duplicate examples; no automatic workflow changes. Inline and expanded creation share validation. Prevent duplicate submits. Warn before discarding unsaved edits in the composer or settings.
- **Administration:** The host supplies roles, capabilities, status options and async mutation callbacks. Render unavailable actions consistently across all entry points, with a reason where appropriate. Never rely on the UI to enforce permissions. The host authorizes every operation and owns invitations, audit collection, uploads and persistence. Examples simulate outcomes locally. Distinguish initial loading, empty with a next action, no matches with Reset, retryable error and access denied without stale records.

### 3. As a keyboard or pointer user, I can navigate without losing my place.

- **Sidebar:** Default 244 px, adjustable from 192 to 330 px. Dragging below 48 px collapses on release. Escape or pointer cancellation restores the starting state. Left/Right on the divider adjusts 8 px. Toggle with the labeled button or `[` outside editable fields. A collapsed desktop sidebar previews on hover without shifting content or changing saved width. Allow the pointer to cross into the preview. Escape dismisses it and restores focus. Store only committed width, pinned state and folded groups under an opt-in workspace key. Invalid or blocked storage falls back to memory.
- **Search:** Open with Cmd/Ctrl+K or the search button. Focus the input. Match supplied actions, destinations and issue titles/IDs locally. An optional async search callback receives the query and an abort signal. Cancel superseded requests and ignore stale completions, including after closing. Show pending, error/retry and no matches. Up/Down wraps; Enter runs one highlighted action; Escape closes and returns focus. Suppress global shortcuts during composition, in unrelated editable controls and beneath higher-priority dialogs. Shortcuts can be disabled.
- **List and board:** Share selection, filter and record state. Rows and cards open a default detail panel with title, metadata, description and status control. Change status from the list, board or details. In the demo the change appears immediately in every view. In controlled mode emit one request and render the host's next value. If filtering removes a focused item, move focus to its nearest visible neighbor or the empty-state heading. No drag required.
- **Keyboard:** Tab reaches each region and its actions. Up/Down moves between list rows, inbox rows and cards in one column. Left/Right moves between board columns, keeping the nearest valid row. Empty columns have a labeled focus target. Enter opens; Escape closes the topmost overlay first. Preserve normal navigation inside menus and text fields. Return focus to the invoker or a safe fallback when it disappears.
- **Narrow layouts:** Below 768 px use a navigation drawer, a full-width detail view and one inbox pane at a time with Back. Preserve the selected row and scroll position on return. Keep horizontal scrolling inside boards and wide tables, not the page. Collapse inspectors and settings navigation to one pane; keep bulk actions reachable. Touch users never need to hover.

### 4. As a designer, I can change the theme without breaking the host app.

Start with the original workspace's compact proportions: 13 px desktop text, 28 px navigation rows, 32 px menu items, 44 px header, fine dividers, muted surfaces and a restrained violet accent. Use relative text sizes, visible focus and larger touch targets where needed. Status always has a text or icon cue beyond color. Match the interaction and density, not another product's branding.

Ship semantic, namespaced CSS variables for surfaces, text, strokes, focus, status, spacing, radii and motion. Light, dark and live system modes; system by default. Scope overrides to the nearest provider, including portaled content. Two differently themed workspaces can coexist. Respect reduced motion and avoid layout shifts on hydration. Target WCAG 2.2 AA, including text contrast, keyboard reachability, focus visibility and reflow. Accessibility takes priority over exact reference colors.

### 5. As a maintainer, I can verify what users will actually install.

Use a pnpm workspace and Turborepo with one React package, one authored registry, a Next.js/Fumadocs documentation app and disposable consumer fixtures. The docs app doubles as the local project entry point. Include a live workspace, quick start, component and block pages, keyboard guides, dependencies, props, copyable examples and upgrade guidance. Every visible install command must come from tested release metadata. Demonstrate empty, loading, no-results and retry states, not only populated screens.

Use semantic versioning. Publish a compatibility table between immutable block releases and supported package versions. An npm upgrade must not edit copied blocks. Block updates are reviewed source diffs rather than automatic replacements. Document breaking changes, support policy and migrations. The builder owns internal filenames, build tooling, implementation details and exact prop names consistent with these contracts.

## Extraction and release boundaries

| Source | Treatment |
| --- | --- |
| Original workspace CSS, theme, sidebar divider, navigation search, toolbar, dialogs, list and board interactions | Extract owned, reusable behavior and tests. Separate routes, storage, data, product names and styling side effects. Record provenance. |
| Existing shadcn controls | Reuse verified permissive source with required notices. Map the 34 files to the inventory above. Track the source, license, changes and tests for each family and block. If reuse rights are unclear, implement the public behavior independently. |
| 15 files importing Animate UI | Reimplement required behavior on permissive primitives. Do not copy or bundle restricted component source. Exclude unverified third-party code, marks, sample records and fonts. |

Build privately first. Target MIT for eligible original work, preserving all required notices. Include contribution guidance, security reporting, changelog and run-local instructions. Review rights and scan the public candidate tree, history, examples, built package and registry payloads for private data or internal infrastructure. Do not publish an internal bootstrap history. Prepare a clean public source history if required. Public repository visibility, npm publication and public site deployment require separate release authorization.

## Acceptance criteria

Test the installed result, not just the monorepo preview. The primary acceptance environment is a clean consumer using the packed package and generated registry served locally. For each of the 61 named families, verify its public import, rendered example in both themes, accessible semantics and applicable keyboard, focus, disabled and error states. Test composed controls through their public behavior, including pasting a complete code, selecting a date without a pointer and dismissing nested panels. A missing export or placeholder preview is a release blocker. No public releases or real customer data for testing.

1. **Install:** A clean React 19 fixture renders controls with the stylesheet and no Tailwind or Next dependency. Clean Next.js fixtures install each block and the aggregate using the real shadcn CLI and a local package source. Test alias and direct URL paths, custom component directories, repeat installation and a pre-existing edited file. No unresolved imports, duplicate controls, hydration warnings or unrelated changes.
2. **Use:** With the keyboard alone, collapse and resize navigation, find a sample issue, change its status, verify its new column, open an inbox item and return. Check focus restoration, canceling a drag, blocked storage, out-of-order search, no results, custom statuses, error recovery and two independent workspaces. A second host fixture supplies different data and navigation without changing package code.
3. **See:** Review stable screenshots of the workspace, palette and details at 375, 1024 and 1440 px in light and dark. Compare geometry against the source proportions before accepting initial baselines. Verify live system changes, overrides in portals, zoom, reduced motion and no unintended page overflow. Run automated accessibility checks plus manual keyboard and screen-reader smoke tests; resolve critical/serious findings and document manual results.
4. **Upgrade:** Customize a copied sidebar. Upgrade the package against a compatible local patch fixture. Confirm the sidebar file is byte-for-byte unchanged, builds and still works. Verify registry updates expose a reviewable diff. Validate generated registry schemas, dependency closure, docs examples and release metadata in CI.
5. **Release readiness:** Type checking, lint, production builds, public behavior tests with Vitest and Playwright, license inventory and artifact checks all pass. Show the actual packed file list and installation results. Keep public distribution disabled until authorized.

**Product workflow checks for the 14 blocks**

- Save a view with a label and two alternative priorities. Reopen it, switch to Board and back, and verify identical matching IDs and restored list columns. Select two records and check that the bar and palette show the same count and send the same IDs. Simulate one failure and retry only that record.
- Expand a partially completed composer, create a scoped label, attach a file, simulate a rejected save and retry. Verify one record, no lost input and correct focus after each dismissal. Open its inspector and add a child without navigating away.
- Complete workspace setup with a rejected slug followed by a valid one. Edit a preference and cancel leaving. In Members, filter pending invitations, change a role with a fake host and cancel a suspension. Verify a read-only user cannot invoke either mutation through menus or shortcuts.
- Test local and server-paged tables with keyboard sorting, column changes, a disabled row and page-only selection. Change pages and workspace; verify no prior selection or data leaks. Filter redacted audit events across a date boundary. Test denied, empty and error states separately. Capture the toolbar, composer, table and settings in the same theme and viewport matrix as the workspace.

## Out of scope for v1

No marketing pages, project-management backend, authentication, hosted sync, AI integrations, app migrations, proprietary assets, custom CLI, paid tiers or general-purpose drag-and-drop engine. The source application stays unchanged.

**Later candidates, not counted in v1:** project timeline and milestone planning (frame 56), interactive progress charts (55), automation template gallery (10), full help center (22), docked chat (53), rich-text comments with mentions, event scheduler, billing and usage screens, and advanced permission matrices. Prioritize these only when a second product needs the behavior beyond the existing slots and recipes.

## Reference contracts

[shadcn registry item schema](https://ui.shadcn.com/docs/registry/registry-item-json) · [Registry namespaces](https://ui.shadcn.com/docs/registry/namespace) · [npm scopes](https://docs.npmjs.com/cli/using-npm/scope/) · [Animate UI license](https://github.com/imskyleen/animate-ui/blob/main/LICENSE.md) · [WCAG 2.2](https://www.w3.org/TR/WCAG22/)
