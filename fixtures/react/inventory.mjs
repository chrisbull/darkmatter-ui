import assert from 'node:assert/strict';
import * as installed from '@darkmatter-ui/react';

// Pinned to the approved design, not derived from the implementation.
const foundations = `
Button IconButton Toggle ToggleGroup ButtonGroup
Input Label Textarea Field InputGroup InputOTP NumberInput
Checkbox RadioGroup Select Switch Combobox Slider Calendar DatePicker
Breadcrumb Pagination Tabs Link Container Card ScrollArea Separator Collapsible Accordion AspectRatio
Avatar Badge Kbd Table Typography Alert Empty Skeleton Spinner Progress Toast
DropdownMenu Popover Tooltip ContextMenu HoverCard AlertDialog Dialog Sheet Drawer
`.trim().split(/\s+/);
const product = `MultiSelect InlineEdit FilterChip SelectionBar SplitPane ColorSwatchPicker
IconPicker DateRangePicker FileDropzone ActivityFeed
MetricCard SortableHeader TimeSeriesChart`.split(/\s+/);
const shell = `AppShell AppSidebar SidebarHeader SidebarFooter SidebarGroup SidebarItem AppSwitcher ThemeToggle ThemeSwitch AppHeader HeaderAction StatusBar StatusChip PageTitle StatGroup Stat SectionCard SectionLabel Rows ListRow KeyValueRow MeterRow OverviewGrid Gauge IconStack PageSkeleton LoadingLine SaveStatus ApprovalCard TaskRows ThinkingSteps TypingBubble TextDiff SubmitButton CopyContent LiveTime NavigationTabs WorkspaceSections WorkspaceDialog NavSearch EventCalendar PhotoCropper`.split(/\s+/);
assert.equal(new Set(shell).size, 42);
const helpers = `ThemeProvider useSidebarSize usePaneResize useCommandSearch useCommandSelection
useViewState usePageSelection useBulkActions`.split(/\s+/);
assert.equal(new Set(foundations).size, 51);
assert.equal(new Set(product).size, 13);
assert.deepEqual(Object.keys(installed).sort(), [...foundations, ...product, ...shell, ...helpers].sort());
