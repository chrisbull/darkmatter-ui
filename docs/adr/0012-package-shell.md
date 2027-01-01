# 0012. The shell lives in the package

**Context.** Copying the frame into each app made navigation, widths and page spacing drift. Fixes required separate edits in every consumer.

**Decision.** Ship the shell, sidebar state, header, status and page primitives together in the React package. Use the registry for routing, data and composition. Keep Next imports in templates. Every page owns one Container and AppShell sizes it. This replaces the shell exception in [0011](0011-page-container.md).

**Options considered.** A copied shell would make a new app look right until its first local change. Shared CSS alone would leave keyboard handling, persistence and responsive drawers duplicated.

**Consequences.** Hosts can change their links and data without forking the frame. The starter uses request cookies to render theme and navigation before hydration, which requires dynamic rendering. Static hosts can supply defaults instead. New shell needs go into the shared package with a preview and tests. The dependency-free check catches common source-level mistakes and allows a documented one-line exception.
