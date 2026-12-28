'use client';
import { ThemeProvider } from '@darkmatter-ui/react';

import { useViewState } from '@darkmatter-ui/react';

import { ViewToolbar, localRows } from '../../../registry/blocks/view-toolbar';

const projects = [
  { id: '01', name: 'Tide atlas', owner: 'Design', phase: 'Research' },
  { id: '02', name: 'Terrain viewer', owner: 'Studio', phase: 'Review' },
  { id: '03', name: 'Beacon', owner: 'Platform', phase: 'Build' },
  { id: '04', name: 'Field guide', owner: 'Studio', phase: 'Research' },
  { id: '05', name: 'Vector editor', owner: 'Design', phase: 'Build' },
  { id: '06', name: 'Layer sync', owner: 'Platform', phase: 'Review' },
];
const columns = [
  { id: 'name', label: 'Project', value: (row: (typeof projects)[number]) => row.name, width: 220 },
  { id: 'owner', label: 'Team', value: (row: (typeof projects)[number]) => row.owner },
  { id: 'phase', label: 'Phase', value: (row: (typeof projects)[number]) => row.phase },
];

export default function ToolbarExample() {
  return (
    <ThemeProvider className="dm-ui">
      <Demo />
    </ThemeProvider>
  );
}
function Demo() {
  const controller = useViewState('projects', {
    layout: 'list',
    group: '',
    visible: ['phase'],
    search: '',
    filters: { match: 'and', rules: [] },
  });
  const rows = localRows(
    projects,
    controller.value,
    (row, field) => columns.find((column) => column.id === field)?.value(row),
    (row) => `${row.name} ${row.owner} ${row.phase}`,
  );
  return (
    <div className="dmx-resource dm-ui">
      <ViewToolbar
        controller={controller}
        label="projects"
        fields={columns}
        quick={[{ label: 'In review', condition: { field: 'phase', operator: 'is', value: 'Review' } }]}
        properties={[{ id: 'phase', label: 'phase' }]}
        leading={<strong>{rows.length} projects</strong>}
      />
      <ul style={{ padding: '1rem', lineHeight: 2 }}>
        {rows.map((row) => (
          <li key={row.id}>
            {row.name}
            {controller.value.visible.includes('phase') && ` · ${row.phase}`}
          </li>
        ))}
        {!rows.length && <li>No matches</li>}
      </ul>
    </div>
  );
}
