# Architecture decisions

One short file per lasting decision, numbered in order: `0001-<topic>.md`. Write one when a choice would be easy to undo by mistake (stack, data model, a trade-off, an option turned down). Never rewrite an old one: when a decision changes, add a new record that says which one it replaces.

Each record has four parts:
- **Context**: the problem and what forced a choice.
- **Decision**: what was chosen.
- **Options considered**: the others, and why they lost.
- **Consequences**: what this makes easier and harder.

## Records
- [0001. Inventory private source before extracting controls](0001-private-extraction.md)
- [0002. Keep portals inside the nearest theme](0002-scoped-portals.md)
- [0003. Install copied blocks from the local docs host](0003-private-registry.md)
- [0004. Review a history-free selection, not the private repository](0004-source-boundary.md)
- [0005. Keep drag gestures local to editable blocks](0005-drag.md)
- [0006. Serve the private catalog over local stdio](0006-catalog-mcp.md)
- [0007. Check rendered components in the catalog and installed apps](0007-pixel-audit.md)
- [0008. Keep every deployable app under `apps/`](0008-apps-layout.md)
- [0009. Make the repository public from one fresh commit](0009-public-repository.md)
- [0010. Publish only the controls package to npm](0010-npm-controls.md)
- [0011. Use one page container](0011-page-container.md)
- [0012. The shell lives in the package](0012-package-shell.md)
- [0013. Share dashboard interactions, not business logic](0013-dashboard-controls.md)
