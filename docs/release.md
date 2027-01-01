# Release inventory

**Controls 0.2.0 on npm since 2027-01-01.** The repository is public. The original work is licensed under [MIT](../LICENSE). Editable blocks and starter templates come from the local kit, not npm. Dependencies keep their own licenses. The controls and layouts implement the documented behavior independently, including replacements for 15 restricted motion integrations. No restricted primitives, unverified component copies, third-party fonts or screenshots are included. Resolve any uncertain upstream attribution or replace the material. Each npm publish needs the owner's go-ahead. The registry of blocks is not published.

## What gets installed

- `r/0.2.0/controls.tgz`: [exact package inventory](../release/packed.txt), relative to `package/`. Manifest, README, license, notices, the CLI, agent rules, ESM modules and their declarations, stylesheet and CSS declaration. No bundled dependencies, source maps, tests, application or block code.
- `registry.json` and `r/0.2.0/`: 14 editable blocks, six starter items and five shared items (admin-ui, block-styles, drag, record-fields, issue-tools), plus local package metadata and the archive. [The graph](../registry/items.mjs) defines the exact filenames, dependency closure and editable targets. Items contain source and imports, not dependency implementations. Synthetic tasks, inbox, members and audit examples use fictional records and reserved addresses. No backend is required.
- [Pinned dependencies and full notices](../packages/react/NOTICES.md): 12 external Radix packages (MIT) and Lucide React (ISC with Feather-derived MIT material). Blocks also import Lucide. Retain both icon notices, including the upstream list, in redistributed copies and bundles. Host peers React and React DOM 19 were checked at 19.3.1 (MIT). They are not bundled. Tooling such as TypeScript, Turbo, shadcn CLI, Vitest and Playwright is for builds or checks. Next, Fumadocs and the docs stack are not controls dependencies. Re-audit transitive packages, bundled assets and notices for any site or app distribution; this direct inventory does not clear those outputs.

## Publish the controls

Only `@darkmatter-ui/react` is publishable; every other manifest stays private. npm versions are close to permanent, so publish the exact archive the release check verified, never the package folder:

1. Get the owner's go-ahead for this version.
2. Sign in with `npm login` as a member of the `darkmatter-ui` organization, with two-factor authentication on.
3. On an up-to-date `main`, run `pnpm release`. It stops unless `main` is clean, matches GitHub and has a version that npm doesn't have yet. It then runs `pnpm run ci` and publishes the verified archive. Approve the npm prompt when it appears. `pnpm release --dry-run` does the same without publishing.
4. Wait for the package file, which can lag the version listing by several minutes. Install it from npm in an empty project, then update the changelog and this page.

npm never accepts a number twice. 1.0.0 was published under this name and withdrawn in March 2023, so the first stable release must be 1.0.1 or higher.

## Evidence and limits

Before 0.2.0, forced local CI with the notices included passed all seven build and verification tasks, with zero lint findings, 29 Vitest tests, 170 Playwright cases and 60 control exports. The matrix passed 56 unique installations (14 blocks × direct URL or alias × default or custom paths). A separate customized workspace passed production search after a packed 0.1.0 → 0.1.1 fixture upgrade; the edited sidebar was byte-for-byte unchanged. The patch is synthetic, not a release. An independent clean export passed all seven tasks, 27 Vitest tests and all eight installed Next matrix cases with loopback enabled. These counts precede the source-selection regression tests. Repeat `pnpm run ci` for each release candidate. [Manual keyboard, assistive technology and device checks](accessibility.md) remain open; automation does not establish conformance.

## Reproduce locally

`node release/export.mjs <new-directory>` from an installed workspace writes only the [reviewed paths](../release/source.txt) to a new directory under an existing physical parent. It derives only the display name and port for `app.json` and generates a minimal `.gitignore` so lint skips dependencies, build output and `.data/` browser reports. The verifier compares maintained filenames with the reviewed list before copying. Update the list deliberately: an omitted module or unreviewed addition blocks export. No history, private provenance, launcher, agent configuration, build products or dependency tree is copied. Use a clean parent outside the workspace without ancestor dependencies. Keep this review copy private and disposable.

In that directory run `pnpm install --frozen-lockfile`, `pnpm build`, then `node release/check.mjs`, or run `pnpm run ci`. The check verifies a fresh selection, installed licenses, private guards on every other manifest, archive members and every registry byte against local sources. Never distribute an installed or built checkout. A path inventory and pattern checks are not proof of rights or absence of sensitive data; independently inspect the final selection before authorization.

## External block dependency

Only `issue-tools` and `data-table` request `@dnd-kit/core@6.3.1`. Retain this notice in redistributed copies or bundles. The registry ships imports, not the implementation.

```text
MIT License

Copyright (c) 2021, Claudéric Demers

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
