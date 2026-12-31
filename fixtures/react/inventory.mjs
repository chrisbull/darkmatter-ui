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
IconPicker DateRangePicker FileDropzone ActivityFeed`.split(/\s+/);
const helpers = `ThemeProvider useSidebarSize usePaneResize useCommandSearch useCommandSelection
useViewState usePageSelection useBulkActions`.split(/\s+/);
assert.equal(new Set(foundations).size, 51);
assert.equal(new Set(product).size, 10);
assert.deepEqual(Object.keys(installed).sort(), [...foundations, ...product, ...helpers].sort());
