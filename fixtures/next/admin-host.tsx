'use client';
import { useEffect, useState, useRef } from 'react';
import { ThemeProvider } from '@darkmatter-ui/react';
import { WorkspaceSetup } from '@/widgets/darkmatter/workspace-setup';
import { Settings } from '@/widgets/darkmatter/settings';
import { Members } from '@/widgets/darkmatter/members';
import { AuditLog } from '@/widgets/darkmatter/audit-log';
const roles = [
  { id: 'a', label: 'Leaf' },
  { id: 'b', label: 'Root' },
];
const events = [
  '2026-03-08T07:59:59Z',
  '2026-03-08T08:00:00Z',
  '2026-03-09T06:59:59Z',
  '2026-03-09T07:00:00Z',
].map((timestamp, i) => ({
  timestamp,
  id: String(i),
  actor: 'Storm',
  type: 'Edit',
  target: ['Earlier', 'Revised', 'Final', 'Later'][i],
  payload: 'PRIVATE',
  redacted: [{ label: 'Name', before: '[hidden]', after: 'Rock', extra: 'PRIVATE' }],
}));
export default function Page() {
  const [workspaceKey, setKey] = useState('one'),
    [state, setState] = useState<'denied' | 'loading' | 'error'>(),
    [readOnly, setReadOnly] = useState(false),
    [invalid, setInvalid] = useState(false),
    [removed, setRemoved] = useState(false),
    [immediate, setImmediate] = useState(false),
    [many, setMany] = useState(false),
    [expandedRoles, setExpandedRoles] = useState(false),
    [refresh, setRefresh] = useState(false),
    [empty, setEmpty] = useState(false),
    [allow, setAllow] = useState(true),
    [role, setRole] = useState('a'),
    [calls, setCalls] = useState(0);
  const request = useRef<{ resolve: () => void; reject: () => void } | null>(null);
  const run = () =>
    new Promise<void>((resolve, reject) => {
      setCalls((n) => n + 1);
      request.current = { resolve, reject };
    });
  function change(key: string) {
    if (key === 'invalid') {
      setInvalid(true);
      setRemoved(true);
    } else if (key === 'remove-options') setRemoved(true);
    else if (key === 'immediate') setImmediate(true);
    else if (key === 'many') setMany(true);
    else if (key === 'roles') setExpandedRoles(true);
    else if (key === 'refresh') setRefresh(true);
    else if (key === 'empty') setEmpty(true);
    else if (key === 'restrict') setAllow(false);
    else if (key === 'role') setRole('b');
    else if (key === 'identity') setKey('two');
    else if (key === 'denied' || key === 'error' || key === 'loading') setState(key);
  }
  useEffect(() => {
    Object.assign(window, {
      change,
      revoke: () => setReadOnly(true),
      resolveRequest: () => request.current?.resolve(),
      rejectRequest: () => request.current?.reject(),
    });
  }, []);
  const scope = { workspaceKey, state, onRetry: run };
  return (
    <ThemeProvider className="dm-ui dm-container">
      <button onClick={() => setReadOnly(true)}>Read only</button>
      <button onClick={() => change('identity')}>Switch identity</button>
      <button onClick={() => request.current?.reject()}>Reject</button>
      <button onClick={() => request.current?.resolve()}>Resolve</button>
      <output>{calls}</output>
      <WorkspaceSetup {...scope} prefix="local/" canCreate={!readOnly} onCreate={run} onContinue={run} />
      <Settings
        onDirtyChange={(dirty) => (document.body.dataset.dirty = String(dirty))}
        {...scope}
        canEdit={!readOnly}
        value={{
          notifications: [{ id: '1', label: 'Digest', enabled: refresh, description: 'Daily' }],
          labels: [{ id: 'x', label: 'Fir', color: invalid ? 'red' : 'moss' }],
          statuses: [{ id: 'draft', label: 'Draft', group: invalid ? 'b' : 'a' }],
        }}
        colors={[
          { id: 'moss', label: 'Moss', swatch: refresh ? 'green' : 'olive' },
          ...(removed ? [] : [{ id: 'red', label: 'Red', swatch: 'red' }]),
        ]}
        groups={removed ? roles.slice(0, 1) : roles}
        onSave={(next) => {
          document.body.dataset.saved = JSON.stringify(next);
          return run();
        }}
      />
      <Members
        {...scope}
        roles={expandedRoles ? [...roles, { id: 'c', label: 'Twig' }] : roles}
        rows={
          empty
            ? []
            : [
                { id: '1', name: 'Pine', status: 'active', role, canChangeRole: allow, canSuspend: allow },
                ...(many
                  ? Array.from({ length: 25 }, (_, i) => ({
                      id: `row-${i}`,
                      name: `Ash ${i}`,
                      status: 'pending' as const,
                      role: 'a',
                    }))
                  : []),
                ...(refresh ? [{ id: '2', name: 'Elm', status: 'pending' as const, role: 'a' }] : []),
              ]
        }
        readOnly={readOnly}
        canInvite={allow}
        onRoleChange={immediate ? (_, id) => setRole(id) : run}
        onSuspend={run}
        onInvite={run}
      />
      <AuditLog
        {...scope}
        emptyAction={<button onClick={() => setEmpty(false)}>Refresh events</button>}
        events={empty ? [] : events}
        presets={[{ label: 'Transition day', range: { start: '2026-03-08', end: '2026-03-08' } }]}
      />
    </ThemeProvider>
  );
}
