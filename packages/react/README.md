# @darkmatter-ui/react

106 React controls with scoped light and dark themes, for SaaS and admin workspaces. MIT licensed.

```sh
npm install @darkmatter-ui/react react@19 react-dom@19
```

ESM only, with TypeScript types. Provide React and React DOM 19 in the host, and import `@darkmatter-ui/react/styles.css` once. No Next.js, Tailwind, global reset or required provider. Use a client component for event handlers and state.

```tsx
import '@darkmatter-ui/react/styles.css';
import { Button, Checkbox, Dialog, Input, ThemeProvider } from '@darkmatter-ui/react';

export function Preferences() {
  return (
    <ThemeProvider theme="system" style={{ '--dm-radius': '6px' }}>
      <Dialog.Root>
        <Dialog.Trigger asChild><Button>Preferences</Button></Dialog.Trigger>
        <Dialog.Content>
          <Dialog.Title>Preferences</Dialog.Title>
          <Dialog.Description>Choose how to receive updates.</Dialog.Description>
          <label>Display name<Input name="name" /></label>
          <label><Checkbox name="weekly" defaultChecked /> Weekly email</label>
          <Dialog.Close asChild><Button variant="primary">Done</Button></Dialog.Close>
        </Dialog.Content>
      </Dialog.Root>
    </ThemeProvider>
  );
}
```

## Page layout

Every page has one `Container`. `AppShell` sizes it. Never nest containers or add page widths or gutters. Install the controls from npm and the optional `app-starter` template from the local registry.

```tsx
import { Container } from '@darkmatter-ui/react';

export default function Page() {
  return (
    <Container>
      <h1>Projects</h1>
      <p>Your shared projects appear here.</p>
    </Container>
  );
}
```

`Container` accepts native div props and a ref. Use `<main className="dm-container">` instead when the page already has a wrapper. Outside the shell both use a 1240px maximum and responsive gutters. Inside AppShell the panel width drives the layout.

Use AppSidebar, AppHeader and StatusBar for the frame. Place the Settings SidebarItem directly before ThemeToggle in SidebarFooter. StatusChip uses quiet text in StatusBar. Pass a complete server-rendered initial preference (width, pinned and folded) to AppSidebar and defaultTheme to ThemeProvider. ThemeSwitch and ThemeToggle share that provider or accept theme and onThemeChange. Use a storageKey to remember local choices. Use asChild with a single anchor or router link for navigation and linked rows.

The app-starter registry item supplies an App Router layout and four routes. Follow the bundled `darkmatter.md` and run `npx darkmatter-ui check` in the consumer. The checker follows static JSX imports from layouts, including workspace packages and tsconfig paths. It cannot evaluate dynamically composed components. End an exceptional line with `// dm-ignore: reason` or `/* dm-ignore: reason */`.

## Composition

- `Button` defaults to `type="button"`. Variants: `default`, `primary`, `ghost`, `danger`. `IconButton` requires a nonempty `label`; pass the icon as a child. Its focus and hover tooltip uses the same name. Set `tooltip={false}` when another overlay provides the hint.
- `Input` forwards native props and refs. Associate a label and use `aria-invalid` and `aria-describedby` for errors. `Checkbox` accepts `checked` or `defaultChecked` (including `"indeterminate"`) and `onCheckedChange`.
- `Avatar.Root` contains `Avatar.Image` with `alt` and `Avatar.Fallback`. `Badge` accepts `tone` (`neutral`, `accent`, `success`, `warning`, `danger`); always include a text or icon cue. `Kbd` displays a shortcut, not a listener. `Skeleton` is decorative; supply dimensions via class or style and mark the loading region `aria-busy`.
- `Tabs.Root` takes `value`/`defaultValue` and `onValueChange`. Label `Tabs.List`, then pair each `Tabs.Trigger` with `Tabs.Content` by `value`.
- `Tooltip`, `DropdownMenu`, `Popover` and `Dialog` use `Root`, `Trigger` and `Content`. Use `asChild` around a button, not a second button inside a trigger. `Root` accepts `open`/`defaultOpen` and `onOpenChange`. `Content` includes the portal. Menus provide `Item` (`onSelect`), `Label`, `Group` and `Separator`. Dialogs and popovers include `Title`, `Description` and `Close`. Label a popover with a title or `aria-label`. Dialogs include a backdrop in modal mode; use `modal={false}` for independent panels and choose outside-interaction behavior explicitly.

## Nonmodal dialog identity

With `Dialog.Root modal={false}`, the trigger links to the mounted panel while it is open. Give the panel a `Dialog.Title` or your own accessible name. Each mounted `Dialog.Description` contributes to the description in document order. Omitted parts leave no generated references. Adding, removing or reordering parts updates the links within that dialog only.

The panel, titles and descriptions generate separate IDs unless you provide your own, including on an `asChild` element. Use unique, nonempty IDs. Explicit `aria-controls`, `aria-labelledby` and `aria-describedby` take precedence; supplying `aria-label` suppresses the generated title reference. Pass `aria-describedby={undefined}` to opt out of an automatic description. The host owns the targets of explicit references. Slotted components must forward their props and refs to the DOM element.

## Themes and shortcuts

`ThemeProvider` renders a `div` with `theme="system"` by default. Change `theme` to `light` or `dark` for an override. The host owns theme selection and persistence. Each provider starts a fresh palette. Style the provider via `className` or `style`, including `--dm-surface`, `--dm-panel`, `--dm-text`, `--dm-muted`, `--dm-stroke`, `--dm-accent`, `--dm-on-accent`, `--dm-focus`, `--dm-space` and `--dm-radius`. Check contrast after customizing.

Portals mount under the nearest provider; place it outside clipping and transformed ancestors. Without one, they use the document body and system palette. Keep app shortcuts on the relevant workspace's `onKeyDown`, skip editable targets and composition, and don't register document-wide handlers. The plain React fixture demonstrates two separately controlled dialog roots.


## Workspace interactions

- `useSidebarSize(storageKey?)` returns `width`, `pinned`, `folded`, `toggle()`, `toggleGroup(id)` and divider props. Spread `divider` on a focusable element with `className="dm-divider"` and your own `aria-label`. Width starts at 244 px. Left/Right change it by 8 px, Home/End reach 192/330, Enter or double-click resets. Drag below 48 px to collapse on release. Escape and pointer cancellation roll back. Use a distinct optional key per workspace; storage failures leave it usable in memory.
- `usePaneResize(width, { initial, min, max, collapse? }, commit)` is the controlled version behind navigation and `SplitPane`. `commit(width, collapse)` runs only for completed changes. `SplitPane` accepts `first`, `second`, divider `label`, `initialWidth`, `minFirst`, `minSecond` and an `active` pane (`first` or `second`) for small containers. Give it a bounded flex parent and provide a way to switch back.
- `useCommandSearch(query, search?)` returns `rows`, `pending`, `error` and `retry`. Keep `search(query, signal)` stable and unmount the results on dismissal. `useCommandSelection(items, run)` exposes `selected` (-1 if empty), `setIndex` and `onKeyDown` for a combobox. Reset the index on query change and link the active option with `aria-activedescendant`.

## Working with record collections

- `useViewState(key, defaults, options?)` keeps an editable preview and named snapshots apart. Change `key` with workspace or permissions. Pass `value`/`onChange` and `views`/`onViewsChange` to control them. `FilterChip` renders separate edit and remove controls; the toolbar restores adjacent focus.
- `usePageSelection(scope, eligible, selected, onChange)` intersects stable IDs and requests a reset across scopes. Always acknowledge the reset with `[]`. `useBulkActions` accepts the scope, eligible and selected IDs, selection callback and host action definitions. An optional sixth argument lists authorized single-record IDs (defaults to the eligible page). Use `run(actionId, ids, 'row')` for a row; the default is the current bulk selection even for one ID. `canRun` checks the current target set; `retry.origin` distinguishes row feedback from a selection retry. A result may specify `failedIds`; `SelectionBar` announces the count and accepts actions, retry and clear handlers. These utilities do not authorize or persist mutations.

## Record controls

- `ColorSwatchPicker`: provide `label`, named `colors` (`name`, `color`), selected name `value` and `onChange`. Arrow keys select within one native radio group.
- `FileDropzone`: provide `label`, `files` and `onChange`. Optional `accept`, `maxBytes` and `allowDrop` control local selection; `state(file)` reports host progress (0–100) or an error. `onRetry(file)` is explicit. Nothing uploads automatically. Validate again in your service.
- `ActivityFeed`: supply ordered `events` with unique `id`, safe display strings `actor`, `time`, `action`, `target` and optional `details`. Pass `onLoadMore` and `loading` for host pagination.

## Dashboard controls

- `MetricCard` renders a `Stat` as a button. Pass `label`, `value`, `selected` and `onClick`. A named `StatGroup` can control which metric appears in a chart.
- `TimeSeriesChart` takes a `label` and ordered `points`. Each `TimeSeriesPoint` has a label, a number or `null`, and optionally a `comparison` with its own label and value. Supply one point per equal interval. Use `formatValue` for units. The chart and table preserve missing readings.
- `SortableHeader` replaces a column `th`. Set `direction` on the active column only. Use `onSort` to update that column and reorder the rows in the host.

## Complete control set

See the [pinned import inventory](https://github.com/chrisbull/darkmatter-ui/blob/main/fixtures/react/inventory.mjs) and [working TypeScript examples](https://github.com/chrisbull/darkmatter-ui/blob/main/fixtures/react/examples.tsx). Use `ComponentProps<typeof Control>` for each exact prop type. Unless controlled, `defaultValue`, `defaultPressed` or `defaultOpen` sets the initial state. Native inputs retain native `onChange` events. Import the stylesheet once.

- `Preferences`: `ButtonGroup` labels related buttons. `Toggle` uses Space; `ToggleGroup` takes `options` and selected IDs, arrows move focus and Space toggles. `Field` wraps one labelable input, injecting its ID and help/error references. `InputGroup` places adornments around the input. `InputOTP` is one numeric-text field (paste or autofill, default six digits); `NumberInput` uses native min/max/step and supports empty text. `Label`, `Textarea`, `Select`, `RadioGroup`, `Switch` and `Slider` use standard browser keyboard paths. Pass a visible label or accessible name.
- `Preferences` also shows `Link`, `Breadcrumb`, `Pagination` (one-based), `Card`, `Container`, `ScrollArea`, `Separator`, `AspectRatio`, `Table`, `Typography`, `Alert`, `Empty`, `Spinner` and `Progress`. Use semantic children for tables and explicit `as` for heading levels. Tab to a `Collapsible` or `Accordion` header and press Enter or Space; `multiple` allows independent sections.
- `Pickers`: `Combobox` and `MultiSelect` take `Choice[]` and report IDs; type, use arrows and Enter, Escape to close, Backspace on empty text to remove a token. `onCreate` resolves to a choice. `InlineEdit` calls `onSave` on single-line Enter or Save; reject to keep the draft, Escape to cancel. `IconPicker` takes grouped named icons and optional `swatches`; Down from search enters the choices, arrows navigate and Space selects.
- `Dates`: `Calendar` and `DatePicker` use local `YYYY-MM-DD` strings (empty string clears). `DateRangePicker` accepts inclusive `{ start, end }` or `null`, plus labeled presets. Supply `initialDay` for deterministic server rendering of an empty grid, `locale` for display (default en-US), and `isDisabled` to exclude dates. Arrow keys move by day/week, Enter selects, Escape cancels a picker.
- `Panels`: `ContextMenu` opens on right-click or Shift+F10, `HoverCard` on focus or hover. Provide the card’s essential context on the trigger too. `Sheet`, `Drawer` and `AlertDialog` use `title` and `description`, with Cancel initially focused for confirmation. Escape restores trigger focus. `Toast` announces without moving focus; hover or focus pauses `duration` in milliseconds, and Dismiss closes it. Use `Alert` for persistent problems.
