'use client';
import { useState } from 'react';
import { Layers } from 'lucide-react';
import { Workspace } from '@/widgets/darkmatter/workspace';
import { IssueBoard } from '@/widgets/darkmatter/issue-board';
import { IssueList } from '@/widgets/darkmatter/issue-list';
import { RecordInspector } from '@/widgets/darkmatter/record-inspector';
import type { Draft, Issue, Status } from '@/widgets/darkmatter/record-fields';

const review: Status = { id: 'review', label: 'Review', tone: 'accent' };
const published: Status = { id: 'published', label: 'Published', tone: 'success' };

export default function RecordHost() {
  const [scope, setScope] = useState('studio');
  const [permission, setPermission] = useState('one');
  const [state, setState] = useState<'loading' | 'error' | 'denied'>();
  const [readOnly, setReadOnly] = useState(false);
  const [timing, setTiming] = useState('');
  const [moved, setMoved] = useState<string[]>([]);
  const [mode, setMode] = useState('workspace');
  const [statuses, setStatuses] = useState([review, published]);
  const [selected, onSelection] = useState<string[]>([]);
  const [mixed, setMixed] = useState(false);
  const [selectionEvents, recordSelection] = useState<string[][]>([]);
  const [requests, setRequests] = useState<string[]>([]);
  const [saved, setSaved] = useState('');
  const [refreshed, refresh] = useState(false);
  const issues: Issue[] = [
    {
      id: 'A-1',
      title: 'Proofread',
      statusId: refreshed ? 'published' : 'review',
      description: refreshed ? 'Revised by host' : 'Original',
      priority: 'High',
    },
    { id: 'A-2', title: 'Format', statusId: 'retired' },
  ];
  if (timing) {
    issues.splice(1, 1, ...['A-2', 'A-3'].map((id) => ({ id, title: id, statusId: 'review' })));
    for (const issue of issues) if (moved.includes(issue.id)) issue.statusId = 'published';
  }
  const record = (draft: Draft) =>
    setSaved(JSON.stringify({ ...draft, attachments: draft.attachments?.map((file) => file.name) }));
  const controls = {
    issues,
    statuses,
    selected,
    onSelection,
    statusScope: scope,
    onCreate: (draft: Draft) => {
      if (timing !== 'deferred') return record(draft);
      return new Promise<void>((resolve) =>
        window.addEventListener('finish-create', () => resolve(), { once: true }),
      );
    },
    onEdit: (_: string, draft: Draft) => record(draft),
    onStatus: readOnly
      ? undefined
      : async (ids: string[], statusId: string) => {
          setRequests((previous) => [...previous, `${ids.join(',')}:${statusId}`]);
          if (timing) {
            if (timing === 'deferred')
              await new Promise<void>((resolve) =>
                window.addEventListener('finish-status', () => resolve(), { once: true }),
              );
            setMoved(ids);
            return;
          }
          if (!requests.length) {
            if (ids.length === 1 && statusId === 'published') throw new Error('Busy');
            return { failedIds: [ids[ids.length - 1], 'foreign'] };
          }
        },
  };
  const view = {
    ...controls,
    eligible: (issue: Issue) => !mixed || issue.id !== 'A-2',
    onSelection: (ids: string[]) => {
      recordSelection((events) => [...events, ids]);
      onSelection(ids);
    },
    onOpen: () => {},
    display: { ids: true, labels: true, people: true },
  };
  return (
    <>
      <button onClick={() => setScope('other')}>Switch scope</button>
      <button onClick={() => setPermission('two')}>Change permission</button>
      <button onClick={() => setReadOnly(true)}>Read only</button>
      <button onClick={() => setState(undefined)}>Ready</button>
      {(['loading', 'error', 'denied'] as const).map((value) => (
        <button key={value} onClick={() => setState(value)}>
          {value}
        </button>
      ))}
      {['immediate', 'deferred'].map((value) => (
        <button key={value} onClick={() => setTiming(value)}>
          {value}
        </button>
      ))}
      <button onClick={() => refresh(true)}>Refresh record</button>
      <button onClick={() => setStatuses([published])}>Retire review</button>
      <button onClick={() => setStatuses([])}>Remove statuses</button>
      {['inspector', 'list', 'board'].map((layout) => (
        <button key={layout} onClick={() => setMode(layout)}>
          Standalone {layout}
        </button>
      ))}
      <button
        onClick={() => {
          setMixed(true);
          onSelection(['A-1', 'A-2', 'A-1', 'missing']);
        }}
      >
        Set mixed selection
      </button>
      <output aria-label="Selection events">{JSON.stringify(selectionEvents)}</output>
      <output aria-label="Saved draft">{saved}</output>
      <output aria-label="Requested IDs">{requests.join(';')}</output>
      {mode === 'inspector' ? (
        <RecordInspector issue={issues[0]} actions={controls} close={() => setMode('workspace')} />
      ) : mode === 'list' ? (
        <IssueList {...view} />
      ) : mode === 'board' ? (
        <IssueBoard {...view} />
      ) : (
        <Workspace
          host={{
            ...controls,
            state,
            permissionKey: permission,
            onRetry: () => setState(undefined),
            space: { id: scope, name: 'Studio' },
            navigation: [{ id: 'all', label: 'All', icon: Layers }],
            current: 'all',
            onNavigate: () => {},
            filter: '',
            onFilter: () => {},
          }}
        />
      )}
    </>
  );
}
