# 0002. Keep portals inside the nearest theme

**Context.** Two workspaces can share a document without sharing a palette, overrides or shortcuts. Server-rendered controls need the right colors before hydration.

**Decision.** Resolve system appearance with CSS and give each `ThemeProvider` its own Radix portal container. Wait for that container rather than first mounting in the body. Standalone controls use the system palette and default body portals. App shortcuts belong on workspace elements, not `document`. For simultaneous nonmodal dialogs, route a document-level Radix Escape to the focused workspace's dialog instead of dismissing a sibling.

**Options considered.** A document class can represent only one theme. Duplicating computed styles onto body portals loses live inheritance and requires observing every override. A global keyboard dispatcher would register shortcuts even when the host doesn't want any.

**Consequences.** Theme tokens and live overrides flow through ordinary CSS inheritance. Keep the provider outside transformed or clipping containers. Use one modal dialog at a time; choose nonmodal panels for concurrent interaction. The packed browser fixture tests both dismissal orders, nested Escape and first paint.
