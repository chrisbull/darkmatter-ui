/** Everything the page says and every made-up record it shows. Edit copy here or in the section's component. */

export type Status = 'Todo' | 'In progress' | 'In review' | 'Done'
export type Person = 'A' | 'J' | 'S' | 'R'

/** Ring colour, and how much of the ring is filled. */
export const statuses: Record<Status, { color: string; fill: string }> = {
  Todo: { color: '#8d8d95', fill: '0%' },
  'In progress': { color: '#d99a3d', fill: '50%' },
  'In review': { color: '#4fa57c', fill: '75%' },
  Done: { color: '#7674e0', fill: '100%' },
}

export const faceColors: Record<Person, string> = { A: '#f2b3c4', J: '#a9d8c1', S: '#c4c2ff', R: '#f0cf9a' }

export interface Issue {
  id: string
  title: string
  status: Status
  person: Person
  label: string
}

export const issues: Issue[] = [
  { id: 'ORB-142', title: 'Keep the filter when you switch layout', status: 'In progress', person: 'A', label: 'Web' },
  { id: 'ORB-143', title: 'Sidebar divider jumps at 125% zoom', status: 'In progress', person: 'J', label: 'Bug' },
  { id: 'ORB-144', title: 'Long names push the date off the row', status: 'In review', person: 'S', label: 'Bug' },
  { id: 'ORB-145', title: 'Undo for bulk status changes', status: 'Todo', person: 'R', label: 'Web' },
  { id: 'ORB-146', title: 'Invite someone from the members page', status: 'Todo', person: 'A', label: 'Admin' },
  { id: 'ORB-147', title: 'Show why a filter hides a row', status: 'Todo', person: 'J', label: 'Web' },
  { id: 'ORB-148', title: 'Audit log by calendar day', status: 'Done', person: 'S', label: 'Admin' },
]

/** Group order in the list, and column order on the board. */
export const listOrder: Status[] = ['In progress', 'In review', 'Todo', 'Done']
export const boardOrder: Status[] = ['Todo', 'In progress', 'In review', 'Done']

export const boardSteps = [
  { title: 'Start with a list.', text: 'Grouping, filters, selection and empty states are already in it.' },
  { title: 'Flip it to a board.', text: 'Same seven issues, same data. You swap one block for another.' },
  { title: 'Open one.', text: 'The inspector edits in place and puts you back where you were.' },
]

export interface Command {
  name: string
  keys: string
}

/** The still picture of the command menu in the control wall. */
export const wallCommands: Command[] = [
  { name: 'Create an issue', keys: 'C' },
  { name: 'Go to inbox', keys: 'G I' },
  { name: 'Change status', keys: 'S' },
  { name: 'Assign to', keys: 'A' },
  { name: 'Toggle sidebar', keys: '[' },
]

export const toggleSidebar = 'Toggle sidebar'

/** The command menu that opens in the keyboard section. */
export const commands: Command[] = [
  { name: 'Create an issue', keys: 'C' },
  { name: 'Go to inbox', keys: 'G I' },
  { name: 'Switch to board', keys: 'B' },
  { name: 'Change status', keys: 'S' },
  { name: toggleSidebar, keys: '[' },
]

export const swatches = [
  { name: 'Violet', color: '#8a88f0' },
  { name: 'Green', color: '#5bbd92' },
  { name: 'Amber', color: '#e2a552' },
  { name: 'Red', color: '#e5717f' },
  { name: 'Blue', color: '#5e9fe0' },
]

/** One shape in a block's thumbnail: left, top, width and height in percent, then a tone (v violet, s soft). */
export type Shape = [left: number, top: number, width: number, height: number, tone?: 'v' | 's']

export interface Block {
  name: string
  text: string
  shapes: Shape[]
}

export const blocks: Block[] = [
  { name: 'Workspace', text: 'The shell around everything', shapes: [[0, 0, 24, 100, 's'], [30, 8, 64, 8], [32, 28, 60, 5], [32, 42, 60, 5], [32, 56, 60, 5], [32, 70, 60, 5]] },
  { name: 'Issue list', text: 'Groups, selection and filters', shapes: [[8, 10, 40, 8], [8, 28, 84, 5], [8, 42, 84, 5], [8, 56, 84, 5], [8, 70, 84, 5]] },
  { name: 'Issue board', text: 'Columns you can move between', shapes: [[8, 14, 24, 26], [8, 46, 24, 26], [38, 14, 24, 26, 'v'], [68, 14, 24, 26], [68, 46, 24, 26]] },
  { name: 'Inbox', text: 'A list and a reader', shapes: [[0, 0, 38, 100, 's'], [6, 14, 26, 6], [6, 30, 26, 6, 'v'], [6, 46, 26, 6], [46, 14, 40, 8], [46, 32, 46, 4], [46, 42, 46, 4]] },
  { name: 'Command menu', text: 'Search every action', shapes: [[18, 16, 64, 12], [18, 34, 64, 8, 'v'], [18, 48, 64, 8], [18, 62, 64, 8]] },
  { name: 'Record composer', text: 'Drafts that wait for you', shapes: [[14, 14, 72, 72, 's'], [20, 24, 44, 8], [20, 42, 58, 4], [20, 52, 58, 4], [64, 70, 16, 9, 'v']] },
  { name: 'Record inspector', text: 'Edit every property', shapes: [[56, 0, 44, 100, 's'], [62, 12, 30, 7], [62, 30, 14, 4], [80, 30, 14, 4], [62, 44, 14, 4], [80, 44, 14, 4], [8, 14, 38, 6], [8, 30, 38, 6]] },
  { name: 'View toolbar', text: 'Filter, display and saved views', shapes: [[8, 40, 18, 14], [30, 40, 18, 14], [74, 40, 18, 14, 'v']] },
  { name: 'Data table', text: 'Sort, resize and reorder', shapes: [[8, 12, 84, 10, 's'], [8, 30, 24, 5], [38, 30, 24, 5], [68, 30, 24, 5], [8, 46, 24, 5], [38, 46, 24, 5], [68, 46, 24, 5], [8, 62, 24, 5], [38, 62, 24, 5], [68, 62, 24, 5]] },
  { name: 'Settings', text: 'Sections that save together', shapes: [[8, 14, 22, 6, 'v'], [8, 28, 22, 6], [8, 42, 22, 6], [40, 14, 52, 10], [40, 34, 52, 10], [40, 54, 52, 10]] },
  { name: 'Members', text: 'Invites, roles and suspensions', shapes: [[8, 14, 10, 14], [24, 18, 40, 6], [76, 16, 16, 10], [8, 40, 10, 14], [24, 44, 40, 6], [76, 42, 16, 10], [8, 66, 10, 14], [24, 70, 40, 6], [76, 68, 16, 10, 'v']] },
  { name: 'Audit log', text: 'Who changed what, by day', shapes: [[8, 14, 14, 5], [28, 14, 60, 5], [8, 30, 14, 5], [28, 30, 60, 22, 's'], [8, 62, 14, 5], [28, 62, 60, 5]] },
  { name: 'Workspace setup', text: 'The first two minutes', shapes: [[28, 18, 44, 8], [28, 36, 44, 10], [28, 52, 44, 10], [28, 70, 44, 10, 'v']] },
  { name: 'Sidebar', text: 'Pin it, hide it, resize it', shapes: [[0, 0, 34, 100, 's'], [6, 12, 20, 6], [6, 28, 22, 5, 'v'], [6, 40, 22, 5], [6, 52, 22, 5], [34, 0, 1.5, 100]] },
]

/** Three browsers, two sizes, two themes. */
export const checks = ['Chromium', 'Firefox', 'WebKit'].flatMap((browser) =>
  (['Desktop', 'Phone'] as const).flatMap((size) => (['lt', 'dk'] as const).map((theme) => ({ browser, size, theme }))),
)

export const installCommands = [
  { note: '# add a whole workspace', command: 'pnpm dlx shadcn@4.24.1 add @darkmatter-ui/workspace' },
  { note: '# or take one piece', command: 'pnpm dlx shadcn@4.24.1 add @darkmatter-ui/inbox' },
]
