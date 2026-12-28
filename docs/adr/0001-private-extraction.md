# 0001. Inventory private source before extracting controls

**Context.** The source directory mixes application-specific code, potential shadcn adaptations and 15 direct imports of a restricted motion library. One file represents editable navigation rather than a package control.

**Decision.** Keep the pnpm/Turbo workspace private. Map each file and its rights status in [PROVENANCE.md](../../PROVENANCE.md) before extracting it. Verify each adaptation and retain notices, or implement the public behavior independently. Replace restricted primitives with Radix and CSS. Keep the starter available until the docs app takes over its URL.

**Options considered.** Copying the directory first would bring restricted dependencies into history. Linking the private app would make builds depend on a sibling checkout. Publishing the sidebar in the controls package would make host layout edits harder to preserve.

**Consequences.** Vitest can check the inventory in isolation. Extraction still requires license evidence and behavior tests for each affected target. The inventory is a snapshot: update it deliberately if the source changes. Public distribution requires separate approval.
