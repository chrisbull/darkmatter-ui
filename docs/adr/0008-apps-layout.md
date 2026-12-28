# 0008. Keep every deployable app under `apps/`

**Context.** The public website sat in `website/` with its own npm lockfile, outside the pnpm workspace. Every repo should use the same monorepo layout.

**Decision.** The website lives in `apps/web` as `@private/web`, a normal workspace member on the root lockfile. The catalog stays in `apps/docs` and the library in `packages/react`. There is no `apps/app`, because this repo has no separate main app. Root `build` and `typecheck` include the website. Root lint still skips it, and the release source selection leaves it out.

**Options considered.** Keeping the site outside the workspace needs a second package manager and lockfile. Filtering it out of the root build would let it break unnoticed.

**Consequences.** One install covers everything. `pnpm run ci` now also needs network access to Google Fonts for the website build. The review copy's lockfile lists the website's dependencies although its source is absent. The published package is unchanged.
