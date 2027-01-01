# Darkmatter UI

<picture>
  <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset=".github/readme-phone-dark.png">
  <source media="(max-width: 600px)" srcset=".github/readme-phone-light.png">
  <source media="(prefers-color-scheme: dark)" srcset=".github/readme-wide-dark.png">
  <img src=".github/readme-wide-light.png" alt="Darkmatter UI: an issue board, command menu, date picker and issue inspector, with a round lens showing the same screen in the opposite theme.">
</picture>

A React kit with [106 shared controls](packages/react/README.md), 14 editable [blocks](registry/blocks) and six [starter items](registry/templates). The demo opens on an issue list with fictional records. Use Board, Inbox or Docs to explore. No account or database is required.

Released under the [MIT license](LICENSE). Install the 0.2.0 controls from [npm](https://www.npmjs.com/package/@darkmatter-ui/react). The local registry supplies editable blocks and starter templates.

For dashboards, use [MetricCard](apps/docs/content/docs/metric-card.mdx) to select a measure, [TimeSeriesChart](apps/docs/content/docs/time-series-chart.mdx) to compare periods, and [SortableHeader](apps/docs/content/docs/sortable-header.mdx) to sort a table.

## New app

Start the kit locally to serve the starter. Run the commands below in a fresh Next.js 16 App Router project with React 19, TypeScript, pnpm and shadcn initialized. The starter targets a root `app/` directory. Review conflicts with any generated placeholder layout and page. For other blocks, see [Install locally](#install-locally).

```sh
pnpm add @darkmatter-ui/react@0.2.0
pnpm dlx shadcn@4.24.1 add http://127.0.0.1:3040/r/0.2.0/app-starter.json
npx darkmatter-ui check
```

Edit the name and links in `app/navigation.tsx`. Keep Settings beside the theme toggle in the sidebar footer. Account rows go above them. The status bar shows quiet text and reserves red for danger. The [New app guide](apps/docs/content/docs/app-starter.mdx) covers the layout, overview, list, detail and settings routes. The starter imports the stylesheet, reads saved preferences on the server and installs [darkmatter.md](packages/react/darkmatter.md). The package ships the same file. The checker reports likely shell copies, size overrides, missing rules or layout and nested containers by file and line. For a deliberate exception use `// dm-ignore: reason` or `/* dm-ignore: reason */` on that line. It follows JSX from a layout through static local imports, workspace packages and tsconfig path aliases. An unused import or an unrelated page does not supply a shell. The source scan cannot evaluate dynamic composition.

## Page layout

Every page has exactly one [Container](apps/docs/content/docs/container.mdx). AppShell sizes it. Use `dm-container` on an existing wrapper. Never nest containers, add page widths or add side padding. Outside the shell the maximum width stays 1240px. Shell pages grow with the available panel up to 1840px.

## Run dev locally

Use Node.js 26 and pnpm 12.21.0 (pinned in `package.json`).

1. Install from the lockfile: `pnpm install --frozen-lockfile`
2. Start: `pnpm run dev`
3. Open http://127.0.0.1:3040/ or the [live catalog and installation guide](http://127.0.0.1:3040/docs).

For development behind a reverse proxy, set `DEV_ORIGINS` before starting to a comma-separated list of exact hostnames without schemes, ports or wildcards.

Search `/docs` by purpose or name. Enter opens a match. Escape clears the filter before closing mobile navigation. Use the header to return to the workspace or change the shared theme. The copy buttons need clipboard access; the code is selectable without it.

The catalog needs no secrets or database. Press Ctrl+C to stop it. Restart after editing package or registry source to rebuild the install payloads. In a full checkout, `./setup.sh` installs dependencies and `./run.sh` starts the same dev server. `./run.sh status` checks `/api/health`. `./run.sh stop` stops only a copy started by the launcher and reports an error if the process or port stays active.

The independent website starts with `pnpm --filter @private/web dev` at http://localhost:4104/. See its [README](apps/web/README.md) for the build and settings. The source-only review copy omits the website and launchers.

## Where things are

- `apps/docs`: the workspace demo and catalog, served by `./run.sh`
- `apps/web`: the public website
- `packages/react`: the controls package
- `registry`: the editable blocks and install payloads
- `fixtures`, `tests`, `release`, `tools`: consumer checks, unit tests, release checks, the catalog MCP server and the [README graphic](#redraw-the-readme-graphic) script

## Ask an assistant about the catalog

In a full checkout, run `npm ci --prefix tools/mcp --ignore-scripts` with Node.js 26. Start Claude Code from the checkout root and approve the project server `darkmatter-ui` in `.mcp.json` if prompted. Check `/mcp` for its status. It runs `./run.sh mcp`. For another stdio client, use the absolute path to `run.sh` as the command and `mcp` as its only argument. Alternatively, point a working Node.js 26 executable at the absolute path to `tools/mcp/server.mjs`.

If the system Node is unavailable, you can supply a trusted Node.js 26 executable at `.data/runtime/bin/node`. Only `run.sh` and `setup.sh` prepend that directory to their own PATH when it is executable. Neither script downloads Node. For direct npm or pnpm commands, put the working runtime on your shell PATH first.

- `search_components` lists all controls and editable blocks. Try `{"query":"issue board"}`.
- `get_component` takes an exact ID, e.g. `{"id":"issue-board"}`, and returns the guide and a page you can copy.
- `get_installation` takes the same ID and shows the local install steps without running them.

Lookups work offline without the dev server. Restart the MCP server after changing catalog files. Run `npm test --prefix tools/mcp` for the stdio smoke test. The source-only review copy omits this tooling.

## Try it with the keyboard

- Press `[` to toggle the sidebar. Tab to the divider and use Left/Right to resize or Enter to reset. Escape cancels a drag.
- Press Cmd/Ctrl+K, type `ORB-142`, then Enter. Open its status menu, choose **Done**, then Escape out of the inspector. Switch to **Board** and look under Done. If a status change hides a filtered row, focus moves to a neighbor or the empty heading.
- Use Cmd/Ctrl+K to open **Inbox**. Up/Down moves between messages; Enter opens the reader. Escape returns to the list. On boards Left/Right moves between columns.
- Select rows before opening the palette to act on those IDs. **Filter** changes the records; **Display** changes which properties appear. Both survive layout switches. Use **Views** to save the live preview or cancel changes.
- Try the independent toolbar and resource table on **Docs**. Select a page, sort using the header, reorder columns in Display, and use Left/Right on a column divider to resize.
- Choose **New**, type a title and description, then expand the editor. Labels can be created without leaving the draft. Attachments stay in memory. **Save draft** or Escape puts work away; open **New** again to resume, even after a loading error. Use **More options** to link another record or discard the draft.
- Open an issue in either layout to add a child or edit its properties. On narrow screens choose **Back** to return to the same row. When you resume an edit, fields you left alone reflect the latest record. Children inherit a current status or start in the first available one.

## Try optional admin screens

The workspace still opens on List. These examples use local data and send nothing:

- [Workspace setup](http://127.0.0.1:3040/docs/workspace-setup): try `taken`, correct the address, then open the workspace.
- [Settings](http://127.0.0.1:3040/docs/settings): change notifications, rename labels or move workflow statuses between groups. Choose **Continue with edits** to change sections without losing work, then save once.
- [Members](http://127.0.0.1:3040/docs/members): simulate an invitation, filter pending invitations or cancel a suspension.
- [Audit log](http://127.0.0.1:3040/docs/audit-log): filter by local calendar days and expand a redacted change.

## Drag and drop

In Release blockers, select issues across statuses and drag any selected title to another status, including an empty or collapsed group. Board uses the same selection and accepts drops anywhere in a status column. An unselected issue moves alone. Hold briefly on touch; Escape or dropping outside cancels. Use Actions to move a selection without dragging. Drag a table heading to reorder columns, or use Display. Neither gesture reorders records.

## Install locally

Start from an initialized Next.js 16 App Router project with React 19, TypeScript, Tailwind 4, pnpm and `components.json`. Keep the local app running. The 0.2.0 blocks require `@darkmatter-ui/react@^0.2.0` and `lucide-react@1.94.0`. Only blocks that include issue tools or DataTable also install `@dnd-kit/core@6.3.1` (MIT).

The controls come from npm by default. If you want to test an unpublished build, add this line to the consuming project's `.npmrc`. Remove it to switch back to npm:

```ini
@darkmatter-ui:registry=http://127.0.0.1:3040/local-npm/
```

```sh
pnpm dlx shadcn@4.24.1 add http://127.0.0.1:3040/r/0.2.0/workspace.json
```

Import `@darkmatter-ui/react/styles.css` once in your layout. Adjust the component path for your aliases:

```tsx
import { Workspace } from '@/components/darkmatter/workspace';

export default function Page() {
  return <Workspace />;
}
```

The URL needs no shadcn alias. To use names instead, merge this entry into `components.json` (the npm scope does not register a shadcn namespace):

```json
{ "registries": { "@darkmatter-ui": "http://127.0.0.1:3040/r/0.2.0/{name}.json" } }
```

```sh
pnpm dlx shadcn@4.24.1 add @darkmatter-ui/workspace
```

Both methods copy editable blocks under the configured components directory. Starter items target app routes and the project rules file. See the [local index](http://127.0.0.1:3040/registry.json). Do not distribute lockfiles pointing at your loopback server.

Install `record-composer.json`, `record-inspector.json`, `view-toolbar.json` or `data-table.json` instead of `workspace.json` for standalone record tools. The table includes the toolbar; the workspace does not install the table. See [the independent TSX examples](apps/docs/examples) and [server paging example](fixtures/next/resources.tsx).

See [the controlled example](fixtures/next/host.tsx), [release inventory and remaining checks](docs/release.md), [contributing](CONTRIBUTING.md), [security reporting](SECURITY.md) and [changes](CHANGELOG.md).

For optional administration, replace `workspace.json` in the command with `workspace-setup.json`, `settings.json`, `members.json` or `audit-log.json`. Each guide includes a standalone page. Hosts own authorization, data and persistence; supply only sanitized audit fields. See [the admin example](fixtures/next/admin-host.tsx).

## Upgrade safely

| Immutable block version | Supported controls | Verified locally |
| --- | --- | --- |
| 0.2.0 (14 blocks and six starter items) | `@darkmatter-ui/react@^0.2.0` | 0.2.0 with a fixture-only 0.2.1 patch |
| 0.1.0 (all 14 blocks) | `@darkmatter-ui/react@^0.1.0` | 0.1.0; workspace also tested with a fixture-only 0.1.1 patch |

Commit your edits first. With the compatible range above in `package.json`, update only the controls. To compare copied source, point the alias at the desired block version and preview changes separately:

```sh
pnpm update @darkmatter-ui/react
pnpm dlx shadcn@4.24.1 add @darkmatter-ui/workspace --diff components/darkmatter/sidebar.tsx
```

Substitute your configured path (for example `widgets/darkmatter/sidebar.tsx`). Decline overwrite prompts. Apply selected changes by hand, inspect the lockfile and source diff, then rebuild and test. Never use `--overwrite` on customized blocks. Only the listed range is supported. Before 1.0 a minor version can break compatibility; after 1.0 that requires a major version. For a breaking change, follow the new version’s migration notes on a branch, update imports and props together, and keep the old pair until tests pass. To migrate from 0.1.0, upgrade the package and refresh the sidebar, toolbar, workspace and block stylesheet together. Their public props are unchanged.

## Check the workspace

Choose the smallest checks for the change and any affected consumers. For sidebar sizing, for example, run `pnpm exec vitest run tests/sidebar.test.js -t 'drag preview'`. For copy alone, check just the changed render or assertion. Use the [pixel audit](#pixel-audit) for rendered UI changes. If no test fits, try the affected path manually and report the gap.

The commands below are a reference, not a checklist. Run full suites only when explicitly requested. For full local CI, run `pnpm run ci` from a clean checkout with Node 26 and pnpm 12.21.0. It installs the frozen lockfile and Playwright’s Chromium, Firefox and WebKit, runs `pnpm turbo run lint typecheck test build`, checks the source selection, licenses, pack and registry with `node release/check.mjs`, then runs `pnpm exec playwright test` against those builds and finally the full distribution matrix. This is local only. Allow registry access or prefill the dependency and browser caches. No release credentials or hosted runner are needed.

- `pnpm lint` checks maintained JavaScript and TypeScript with Oxlint. `pnpm exec vitest run` runs unit and metadata checks.
- In a full checkout with Bash and Node.js 26.4 or later, `node --test tools/lifecycle.test.mjs` checks the launcher, catalog readiness, website ports and ignore rules with local fixtures.
- `pnpm exec playwright test` builds and tests the catalog, [pixel audit](#pixel-audit) and both consumers. Use `pnpm test:next -g 'installed matrix'` with `MATRIX_SHOTS` set to an existing absolute directory for seven views in both themes at three widths. See [accessibility checks and manual checklist](docs/accessibility.md) for scope and limitations.

- `pnpm typecheck` checks package, block and app TypeScript. `pnpm build` builds the controls, registry payloads, local tarball, Next documentation app and public website. The website build needs network access for its font.
- `pnpm test` runs Vitest and both disposable consumer checks. Install Chromium with `pnpm exec playwright install chromium` if not already present. Dependencies need a populated cache or registry access. Consumers use the job scratch directory or system temp folder. If an ancestor contains `node_modules`, choose a clean temporary directory so undeclared imports cannot fall back to host dependencies.
- `pnpm test:docs` builds the production catalog and checks every guide in Chromium at 375, 1024 and 1440 px, in both themes. Set `DOCS_SHOTS` to an absolute directory to retain screenshots. `pnpm test:next` also builds the copied snippets as actual Next pages and checks each standalone block’s theme.
- `pnpm test:react` tests the packed controls outside Next and Tailwind. The [installed examples](fixtures/react/examples.tsx) exercise the expanded inventory in two themes and without a provider. Set `INVENTORY_SCREENSHOTS` to an existing absolute directory for narrow and desktop views. Set `CONTROLS_SCREENSHOT` to an absolute PNG path to retain a reference view.
- `pnpm release` runs the full checks and publishes the controls to npm; add `--dry-run` to try it without publishing. It needs the owner's go-ahead: see [the release steps](docs/release.md#publish-the-controls).
- `pnpm test:distribution` installs each block alone via URL and alias into default and custom directories, typechecks each page and runs the customized workspace after a local patch.
- `pnpm test:next` installs the workspace and table, checks that administration was excluded, then adds the four optional blocks through the pinned shadcn CLI into a clean Next project, builds it and exercises it in Chromium. Set `WORKSPACE_SHOTS` to an existing absolute directory to retain screenshots. `RECORD_SHOTS` captures the editor and inspector in both themes at three widths.

### Pixel audit

From the workspace root, save fresh screenshots for the affected examples. This example selects just the phone Button in Chromium. Adjust `-g` to match the affected cases and omit `--project` to cover all engines.

```sh
mkdir -p .data/pixel-shots
PIXEL_SHOTS="$PWD/.data/pixel-shots" pnpm test:pixels --project=pixels-chromium -g 'phone button$'
```

Open the new images under `.data/pixel-shots/chromium/button/` and compare the relevant states in both themes. The tests assert measurements and interactions, not a match against saved screenshots. For affected consumers, filter `pnpm test:react` (packed controls) or `pnpm test:next` (installed blocks) with `-g` too. `pnpm run ci` includes all three checks without requiring saved images.

For a requested full catalog audit, run from the workspace root after installing dependencies:

```sh
pnpm exec playwright install chromium firefox webkit
pnpm test:pixels
```

The catalog checks every control and block in light and dark themes on phone and desktop. Chromium, Firefox and WebKit simulate reflow at 125%, 150% and 200% by changing viewport and raster scale. A separate Chromium smoke test uses native tab zoom at 100%, 125%, 150% and 200% for Select, an open filter panel and the three dashboard controls. WebKit coverage does not verify Safari.

## Redraw the README graphic

The picture at the top is made from screenshots of the running app, so redraw it when the workspace, command menu, date picker or inspector changes its look. With `pnpm run dev` running:

```sh
node tools/readme-graphic/capture.mjs
```

It writes four images to `.github/`: wide and phone, each in light and dark. It needs network access for the headline font. Set `CHROMIUM_PATH` to use a browser that is already installed. The control and block counts are typed in the script.
