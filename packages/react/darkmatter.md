# Signed-in screens

- Render AppShell in the layout. Use AppSidebar, SidebarHeader, AppSwitcher, SidebarGroup, SidebarItem and SidebarFooter for navigation. Use AppHeader and HeaderAction for page actions, StatusBar and StatusChip for status.
- Pin the Settings SidebarItem at bottom left in SidebarFooter, immediately before ThemeToggle on the same row. Put account rows above them. Keep Settings out of the main navigation group.
- Give each page exactly one Container. AppShell sizes it. Never nest containers, add page gutters or set a page width.
- Never write local sidebar, header, card or row styles. Never override shell sizes or spacing.
- Use PageTitle for headings, OverviewGrid for a rail, StatGroup and Stat for metrics. Use SectionCard with SectionLabel and ListRow for groups, KeyValueRow for facts and MeterRow for progress.
- Use ThemeProvider with System as the default. Offer ThemeSwitch and ThemeToggle. Pass links with asChild.
- Use charts from https://evilcharts.com with the library’s --dm- color and typography tokens.
- If a part is missing, add it to the library and its catalog before using it here.
- Run `npx darkmatter-ui check` from the app root. For a deliberate exception, end that line with `// dm-ignore: reason` or `/* dm-ignore: reason */`. Explain the exception.
