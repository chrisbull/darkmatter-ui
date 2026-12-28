'use client';
import { ThemeProvider } from '@darkmatter-ui/react';
import { useState } from 'react';

import { DataTable, type Column } from '../../../registry/blocks/data-table';

const projects = [
  { id: '01', name: 'Tide atlas', owner: 'Design', phase: 'Research' },
  { id: '02', name: 'Terrain viewer', owner: 'Studio', phase: 'Review' },
  { id: '03', name: 'Beacon', owner: 'Platform', phase: 'Build' },
  { id: '04', name: 'Field guide', owner: 'Studio', phase: 'Research' },
  { id: '05', name: 'Vector editor', owner: 'Design', phase: 'Build' },
  { id: '06', name: 'Layer sync', owner: 'Platform', phase: 'Review' },
];
const columns: Column<(typeof projects)[number]>[] = [
  { id: 'name', label: 'Project', value: (row) => row.name, width: 220 },
  { id: 'owner', label: 'Team', value: (row) => row.owner },
  { id: 'phase', label: 'Phase', value: (row) => row.phase },
];

export default function TableExample() {
  return (
    <ThemeProvider className="dm-ui">
      <Demo />
    </ThemeProvider>
  );
}
function Demo() {
  const [message, setMessage] = useState('');
  return (
    <>
      <DataTable
        label="Projects"
        workspaceKey="studio"
        rows={projects}
        columns={columns}
        getRowId={(row) => row.id}
        pageSize={4}
        eligible={(row) => row.phase !== 'Review'}
        actions={[
          {
            id: 'preview',
            label: 'Preview',
            run: (ids) => {
              setMessage(
                projects
                  .filter((row) => ids.includes(row.id))
                  .map((row) => row.name)
                  .join(' · '),
              );
            },
          },
        ]}
      />
      <output aria-label="Preview">{message}</output>
    </>
  );
}
