'use client';
import { ThemeProvider } from '@darkmatter-ui/react';
import { useState } from 'react';
import { Members, type Member } from '../../../registry/blocks/members';
export default function Example() {
  const [rows, setRows] = useState<Member[]>([
    { id: 'kai', name: 'Kai Lee', status: 'active', role: 'reader', canChangeRole: true, canSuspend: true },
    { id: 'sky', name: 'Sky West', status: 'active', role: 'editor', canChangeRole: true, canSuspend: true },
    { id: 'ray', name: 'ray@example.org', status: 'pending', role: 'reader' },
  ]);
  return (
    <ThemeProvider className="dm-ui">
      <Members
        workspaceKey="atlas"
        roles={[
          { id: 'reader', label: 'Reader' },
          { id: 'editor', label: 'Editor' },
        ]}
        rows={rows}
        canInvite
        onInvite={async (name, role) =>
          setRows((rows) => [...rows, { id: `invite-${rows.length}`, name, role, status: 'pending' }])
        }
        onRoleChange={async (id, role) =>
          setRows((rows) => rows.map((r) => (r.id === id ? { ...r, role } : r)))
        }
        onSuspend={async (id) =>
          setRows((rows) => rows.map((r) => (r.id === id ? { ...r, status: 'suspended' } : r)))
        }
      />
    </ThemeProvider>
  );
}
