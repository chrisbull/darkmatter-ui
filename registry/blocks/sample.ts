import { Blocks, Bookmark, Inbox, ListChecks, UserRound } from 'lucide-react';
import type { Issue, Status } from './issue-tools';
import type { Message } from './inbox';

export const spaces = [
  { id: 'orbit', name: 'Orbit Labs' },
  { id: 'relay', name: 'Relay Studio' },
];
export const statuses: Status[] = [
  { id: 'backlog', label: 'Backlog', tone: 'neutral', symbol: 'dashed' },
  { id: 'todo', label: 'Todo', tone: 'neutral' },
  { id: 'building', label: 'In progress', tone: 'warning', symbol: 'half' },
  { id: 'review', label: 'In review', tone: 'accent', symbol: 'dot' },
  { id: 'done', label: 'Done', tone: 'success', symbol: 'check' },
];
export const navigation = [
  { id: 'inbox', label: 'Inbox', icon: Inbox },
  { id: 'mine', label: 'My issues', icon: UserRound },
  { id: 'all', label: 'All issues', icon: ListChecks, group: 'Product engineering' },
  { id: 'platform', label: 'Platform', icon: Blocks, group: 'Product engineering' },
  { id: 'saved', label: 'Release blockers', icon: Bookmark, group: 'Views' },
];
export function sampleIssues(space: string): Issue[] {
  if (space === 'relay')
    return [
      {
        id: 'REL-7',
        title: 'Refine spacing in the invitation email',
        statusId: 'review',
        assignee: 'TW',
        labels: ['Design'],
      },
    ];
  const records = [
    [
      '148',
      'Map keyboard shortcuts for the canvas',
      'backlog',
      'Design',
      'TW',
      'Normal',
      'Show platform-specific shortcuts next to each tool.',
    ],
    [
      '147',
      'Add regional latency to the connection inspector',
      'backlog',
      'Platform',
      'RA',
      'Low',
      'Compare the closest three regions before starting a session.',
    ],
    [
      '146',
      'Preview archived collections',
      'backlog',
      'Library',
      'MK',
      'Normal',
      'Keep previews read-only, including shared links.',
    ],
    [
      '145',
      'Retain the last open tab after a reload',
      'todo',
      'Desktop',
      'JS',
      'High',
      'Restore the tab only if the viewer still has access.',
    ],
    [
      '144',
      'Check contrast in high-density maps',
      'todo',
      'Design',
      'TW',
      'Normal',
      'Audit contour labels over both map styles.',
    ],
    [
      '143',
      'Expose a retry action for stalled exports',
      'todo',
      'Exports',
      'NM',
      'High',
      'Resume from the last completed tile.',
    ],
    [
      '142',
      'Keep comments anchored when a layer moves',
      'building',
      'Canvas',
      'MK',
      'High',
      'Recalculate comment coordinates when transforms change. Include nested layers and rotated frames.',
    ],
    [
      '141',
      'Add a regression test for rotated frames',
      'building',
      'Quality',
      'JS',
      'Normal',
      'Verify that pins stay on the same corner.',
    ],
    [
      '140',
      'Reduce cold starts for shared previews',
      'building',
      'Platform',
      'RA',
      'High',
      'Preload the index before requesting image tiles.',
    ],
    [
      '139',
      'Update focus order in the color picker',
      'review',
      'Design',
      'TW',
      'Normal',
      'Return focus to the swatch after setting a custom value.',
    ],
    [
      '138',
      'Stream large image exports in chunks',
      'review',
      'Exports',
      'NM',
      'High',
      'Check memory usage with a ten-layer sample.',
    ],
    [
      '137',
      'Normalize pasted coordinates',
      'review',
      'Canvas',
      'MK',
      'Low',
      'Accept both decimal and compass notation.',
    ],
    [
      '136',
      'Support deep links to saved regions',
      'done',
      'Platform',
      'RA',
      'Normal',
      'Preserve the region when switching devices.',
    ],
    [
      '135',
      'Fix the first-run tooltip position',
      'done',
      'Desktop',
      'JS',
      'Low',
      'Clamp the tip to the window on small displays.',
    ],
    [
      '134',
      'Align thumbnail crops in grid view',
      'done',
      'Library',
      'NM',
      'Normal',
      'Use the focal point from the original asset.',
    ],
  ];
  return records.map(([number, title, statusId, label, assignee, priority, description]) => ({
    id: `ORB-${number}`,
    title,
    statusId,
    labels: [label],
    assignee,
    priority,
    description,
    ...(number === '142'
      ? {
          project: 'Terrain viewer',
          milestone: 'Canvas controls',
          links: [{ type: 'related' as const, id: 'ORB-137' }],
          activity: [
            { id: '2', actor: 'Mira Kim', time: '10:24', action: 'moved', target: 'ORB-142 to In progress' },
            { id: '1', actor: 'Theo West', time: 'Yesterday', action: 'added', target: 'Canvas' },
          ],
        }
      : {}),
    parentId: number === '141' ? 'ORB-142' : undefined,
  }));
}
export function sampleMessages(space: string): Message[] {
  return space === 'relay'
    ? []
    : [
        {
          id: 'a',
          subject: 'Review the release checklist',
          body: 'The export and canvas fixes are ready to test together. Can you check the last two desktop steps?',
          sender: 'Mira Kim',
          timestamp: '10:24',
          unread: true,
        },
        {
          id: 'b',
          subject: 'New contour samples',
          body: 'I added the revised light and dark palettes to the sample collection.',
          sender: 'Theo West',
          timestamp: '09:10',
          unread: true,
        },
        {
          id: 'c',
          subject: 'Preview latency is down',
          body: 'The first tile now arrives before the map controls finish loading.',
          sender: 'Rae Ali',
          timestamp: 'Yesterday',
        },
      ];
}
