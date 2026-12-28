# Contributing locally

Use the [local setup](README.md#run-dev-locally) on a branch. Start with a failing behavior test. Keep controls in `packages/react/src`, editable layouts in `registry/blocks` and catalog examples in `apps/docs`. Use fictional records, reserved example addresses and original assets only. Record the origin, rights, notices and tests for changes; replace uncertain source rather than copying it.

Run `pnpm exec vitest run` while iterating and `pnpm run ci` before review. Update the guides, changelog and reviewed file inventories for intentional changes. Include steps to reproduce, browser coverage and outstanding manual checks. Never attach credentials, private records or local logs. Only `packages/react` may be published, following the [release steps](docs/release.md#publish-the-controls). Each publish needs the owner's go-ahead; review is not permission to publish.
