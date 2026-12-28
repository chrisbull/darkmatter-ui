# 0006. Serve the private catalog over local stdio

**Context.** Assistants need accurate examples and installation instructions even when the docs app is stopped.

**Decision.** Load the same catalog, guides, snippet helper and manifests into a read-only MCP server. Use stdio instead of an HTTP listener or a second hosted index. Keep the SDK in an independently locked private development package so React, registry blocks and source review builds do not depend on it.

**Options considered.** Querying the docs site requires a running app. A generated index can drift from the source. A workspace dependency would also enter the source-only review lockfile.

**Consequences.** The private checkout needs a separate install and smoke test. Restart the server to refresh its in-memory catalog. Installation commands are text only.
