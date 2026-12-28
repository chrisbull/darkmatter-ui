# 0003. Install copied blocks from the local docs host

**Context.** A real shadcn install must work before publication, with a private control package and no assumed registry alias. A pnpm override alone does not prevent a direct dependency add from requesting registry metadata.

**Decision.** Generate versioned JSON from the exact files the docs app imports. Use absolute nested URLs and `@components/darkmatter/` targets. Both issue layouts depend on one `issue-tools` item. Serve minimal scoped metadata and a locally packed tarball on loopback. The fixture serves the generated files with an ephemeral origin and its own package scope configuration.

**Options considered.** Workspace links hide broken package exports. Copying pages couples the block to a router. Inlining shared files in both layouts makes later edits conflict. Public hosting or npm publication is not authorized.

**Consequences.** The private host must be running during installation. A control upgrade never writes to copied layouts. Generated payloads are build products, not checked-in releases. `pnpm test:distribution` checks each block, both address forms, reinstallation and a compatible package update.
