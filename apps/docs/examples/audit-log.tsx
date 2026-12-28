'use client';
import { useState } from 'react';
import { Button, ThemeProvider } from '@darkmatter-ui/react';
import { AuditLog } from '../../../registry/blocks/audit-log';
export default function Example() {
  const [empty, setEmpty] = useState(false);
  return (
    <ThemeProvider className="dm-ui">
      <AuditLog
        workspaceKey="atlas"
        emptyAction={<Button onClick={() => setEmpty(false)}>Refresh</Button>}
        events={
          empty
            ? []
            : [
                {
                  id: '2',
                  type: 'Publish',
                  actor: 'Kai Lee',
                  target: 'Trail map',
                  timestamp: '2026-03-09T00:03:00Z',
                  redacted: [{ label: 'Status', before: 'Draft', after: 'Live' }],
                },
                {
                  id: '1',
                  type: 'Invite',
                  actor: 'Sky West',
                  target: 'Invitation',
                  timestamp: '2026-03-08T23:59:00Z',
                  redacted: [{ label: 'Recipient', before: 'None', after: '[redacted]' }],
                },
              ]
        }
      />
      {!empty && (
        <Button variant="ghost" onClick={() => setEmpty(true)}>
          Preview empty log
        </Button>
      )}
    </ThemeProvider>
  );
}
