'use client';
import { ThemeProvider } from '@darkmatter-ui/react';
import { useState } from 'react';
import { WorkspaceSetup } from '../../../registry/blocks/workspace-setup';
export default function Example() {
  const [created, setCreated] = useState(''),
    [open, setOpen] = useState(false);
  return (
    <ThemeProvider className="dm-ui">
      {open ? (
        <p>{created} is open.</p>
      ) : (
        <WorkspaceSetup
          workspaceKey="first"
          canCreate
          prefix="studio.example/"
          regions={[
            { id: 'east', label: 'East' },
            { id: 'west', label: 'West' },
          ]}
          onCreate={async (draft) => {
            if (draft.slug === 'taken') throw Error();
            setCreated(draft.name);
          }}
          onContinue={() => setOpen(true)}
        />
      )}
    </ThemeProvider>
  );
}
