'use client';
import { ThemeProvider } from '@darkmatter-ui/react';
import { useState } from 'react';
import { Settings, type Preferences } from '../../../registry/blocks/settings';
export default function Example() {
  const [value, setValue] = useState<Preferences>({
    notifications: [
      { id: 'mentions', label: 'Mentions', description: 'Notify me when someone tags me.', enabled: true },
      { id: 'digest', label: 'Weekly digest', description: 'Summarize changes each Monday.', enabled: false },
      { id: 'replies', label: 'Replies', description: 'Follow threads I join.', enabled: true },
    ],
    labels: [
      { id: 'trail', label: 'Trail', color: 'green' },
      { id: 'water', label: 'Water', color: 'blue' },
    ],
    statuses: [
      { id: 'new', label: 'New', group: 'planned' },
      { id: 'review', label: 'In review', group: 'active' },
      { id: 'done', label: 'Published', group: 'done' },
    ],
  });
  return (
    <ThemeProvider className="dm-ui">
      <Settings
        workspaceKey="atlas"
        value={value}
        canEdit
        onSave={async (next) => setValue(next)}
        colors={[
          { id: 'green', label: 'Fern', swatch: '#25875d' },
          { id: 'blue', label: 'Lake blue', swatch: '#347ad1' },
        ]}
        groups={[
          { id: 'planned', label: 'Planned' },
          { id: 'active', label: 'In progress' },
          { id: 'done', label: 'Complete' },
        ]}
      />
    </ThemeProvider>
  );
}
