'use client';
import { useEffect, useState } from 'react';
import { Layers } from 'lucide-react';
import { Workspace } from '@/widgets/darkmatter/workspace';
import type { Command } from '@/widgets/darkmatter/command-menu';

// Deliberately resolve even on abort. The picker must ignore obsolete responses.
function search(query: string, signal: AbortSignal) {
  document.body.dataset.request = query;
  signal.addEventListener('abort', () => {
    document.body.dataset.aborted = query;
    delete document.body.dataset.request;
  });
  return new Promise<Command[]>((resolve, reject) => {
    window.addEventListener(
      `finish:${query}`,
      () =>
        resolve([
          {
            id: query,
            kind: 'Issue',
            label: `Remote ${query}`,
            run: () => {
              document.body.dataset.result = query;
            },
          },
        ]),
      { once: true },
    );
    window.addEventListener(`fail:${query}`, () => reject(new Error('Offline')), { once: true });
  });
}
export default function HostExample() {
  const [selected, onSelection] = useState<string[]>([]);
  const [filter, onFilter] = useState('');
  const [changed, setChanged] = useState(false);
  const [requests, setRequests] = useState<string[]>([]);
  const [pendingStatus, setPendingStatus] = useState(false);
  const [failOne, setFailOne] = useState(false);
  const [locked, setLocked] = useState(false);
  useEffect(() => {
    const revoke = () => setLocked(true);
    window.addEventListener('revoke-access', revoke);
    return () => window.removeEventListener('revoke-access', revoke);
  }, []);
  const [status, setStatus] = useState('review');
  const [delayClear, setDelayClear] = useState(false);
  const [switchOnEnter, setSwitchOnEnter] = useState(false);
  const [revision, setRevision] = useState(0);
  const [deferred, setDeferred] = useState(false);
  const [inbox, setInbox] = useState(false);
  const [mail, setMail] = useState<'present' | 'archiving' | 'empty'>('present');
  const [created, setCreated] = useState<string[]>([]);
  const [edits, setEdits] = useState<string[]>([]);
  const [attempts, setAttempts] = useState(0);
  return (
    <>
      <button onClick={() => setPendingStatus(true)}>Defer status</button>
      <button onClick={() => setFailOne(true)}>Fail one</button>
      <button onClick={() => setChanged(!changed)}>Switch account</button>
      <button onClick={() => setLocked(!locked)}>Change access</button>
      <button onClick={() => setDelayClear(true)}>Delay reset</button>
      <button onClick={() => { setDelayClear(false); onSelection([]); }}>Acknowledge reset</button>
      <button onClick={() => setRevision(revision + 1)}>Refresh {revision}</button>
      <button onClick={() => setSwitchOnEnter(true)}>Switch on Enter</button>
      <button onClick={() => setDeferred(true)}>Defer saves</button>
      <button onClick={() => setInbox(!inbox)}>Read messages</button>
      {inbox && (
        <button onClick={() => setMail(mail === 'empty' ? 'present' : 'empty')}>
          {mail === 'archiving' ? 'Confirm archive' : 'Toggle mail'}
        </button>
      )}
      <output aria-label="Account">{changed ? 'beta' : 'alpha'}</output>
      <output aria-label="Requests">{requests.join(';')}</output>
      <output aria-label="Edits made">{edits.join(';')}</output>
      <output aria-label="Created">{created.join(';')}</output>
      <output aria-label="Saves">{attempts}</output>
      <div
        style={{ display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))' }}
        onKeyDown={(event) => {
          // Change account in the same event that queues the palette action.
          if (switchOnEnter && event.key === 'Enter') {
            setChanged(true);
            setSwitchOnEnter(false);
          }
        }}
      >
        <Workspace
          storageKey="trial"
          theme="dark"
          host={{
            space: { id: changed ? 'beta' : 'alpha', name: 'Studio' },
            current: inbox ? 'inbox' : 'work',
            messages: mail === 'empty' ? [] : [{ id: 'm', subject: 'Editorial review', body: 'Ready for review' }],
            onArchive: () => setMail('archiving'),
            navigation: [{ id: 'work', label: 'Edits', icon: Layers }],
            onNavigate: () => onFilter(''),
            permissionKey: String(locked),
            selected: [...selected],
            onSelection: (ids) => {
              if (ids.length || !delayClear) onSelection(ids);
            },
            filter,
            onFilter,
            search,
            issues: [
              { id: 'A-1', title: 'Proofread', statusId: status },
              { id: 'A-2', title: 'Format', statusId: 'retired' },
            ],
            statuses: [
              { id: 'review', label: 'Review', tone: 'accent' },
              { id: 'published', label: 'Published', tone: 'success' },
            ],
            onStatus: locked
              ? undefined
              : (ids, id) => {
                  setRequests((prev) => [...prev, `${ids.join(',')} to ${id}`]);
                  if (pendingStatus) return new Promise<void>((resolve) => {
                    window.addEventListener('finish-status', () => { setStatus(id); resolve(); }, { once: true });
                  });
                  setStatus(id);
                  if (failOne) {
                    setFailOne(false);
                    return { failedIds: ['A-2', 'not-submitted', 'A-2'] };
                  }
                },
            options: {allowWorkspaceLabels:true},
            onEdit: locked ? undefined : (id,draft) => setEdits((prev)=>[...prev,`${id}:${draft.title}:${draft.statusId}`]),
            onCreate: async (draft) => {
              setAttempts((n) => n + 1);
              if (deferred) {
                await new Promise<void>((resolve, reject) => {
                  window.addEventListener('settle-save', (event) => {
                    if ((event as CustomEvent).detail === 'success') resolve();
                    else reject(new Error('Try again'));
                  }, { once: true });
                });
              } else if (!attempts) throw new Error('Try again');
              const label = draft.labelDetails?.[0];
              setCreated((prev)=>[...prev,[draft.title,label?.name,label?.scope,label?.color,draft.attachments?.[0]?.name].join(':')]);
            },
          }}
        />
        <Workspace theme="light" shortcuts={false} />
      </div>
    </>
  );
}
