# Contributing locally

Work on a branch. For code changes, use the [local setup](README.md#run-dev-locally). Start behavior changes with a failing test. Keep controls in `packages/react/src`, editable layouts in `registry/blocks` and catalog examples in `apps/docs`. Use fictional records, reserved example addresses and original assets only. Record the origin, rights, notices and tests for changes; replace uncertain source rather than copying it.

Before review, run only the [checks relevant to the change](README.md#check-the-workspace). For Markdown documentation alone, review the diff, run `git diff --check main` and verify affected links, paths, examples and rules. Test runnable Markdown like code.

Update the guides, changelog and reviewed file inventories for intentional changes. Include steps to reproduce, browser coverage and outstanding manual checks. Never attach credentials, private records or local logs. Only `packages/react` may be published, following the [release steps](docs/release.md#publish-the-controls). Each publish needs the owner's go-ahead; review is not permission to publish.
