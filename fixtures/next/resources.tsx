'use client';
import { useState } from 'react';
import { ThemeProvider, type ViewState } from '@darkmatter-ui/react';
import { DataTable, type TableQuery, type ResourceAction } from '@/widgets/darkmatter/data-table';

const rows = ['Zinc', 'Blue', 'Dove', 'Amber', 'Quartz'].map((name, i) => ({
  id: 'abcde'[i],
  name,
  team: i % 2 ? 'Studio' : 'Research',
}));
const columns = [
  { id: 'name', label: 'Name', value: (row: (typeof rows)[number]) => row.name },
  { id: 'team', label: 'Team', value: (row: (typeof rows)[number]) => row.team },
];
export default function Resources() {
  const [rotate, setRotate] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const [server, setServer] = useState(false);
  const [query, setQuery] = useState<TableQuery>({
    page: 0,
    pageSize: 3,
    search: '',
    filters: { match: 'and', rules: [] },
  });
  const [calls, setCalls] = useState<string[]>([]);
  const [controlled, setControlled] = useState(false);
  const [selection, setSelection] = useState<string[]>([]);
  const [view, setView] = useState<ViewState>({
    layout: 'table',
    group: '',
    visible: ['name', 'team'],
    search: '',
    filters: { match: 'and', rules: [] },
  });
  const [rowOnly, setRowOnly] = useState(false);
  const [defer, setDefer] = useState(false);
  const [excluded, setExcluded] = useState(false);
  const [locked, setLocked] = useState(false);
  const [other, setOther] = useState(false);
  const [state, setState] = useState<'empty' | 'loading' | 'denied' | 'error'>();
  const actions: ResourceAction[] = ['Export', 'Suspend'].map((label) => ({
    id: label.toLowerCase(),
    label,
    placement: rowOnly ? 'row' : undefined,
    destructive: label === 'Suspend',
    run(ids) {
      setCalls((prev) => [...prev, `${label.toLowerCase()}:${ids.join(',')}`]);
      if (defer)
        return new Promise<{ failedIds: string[] }>((resolve, reject) => {
          window.addEventListener(
            'reject-export',
            () => {
              setDefer(false);
              reject(new Error('Offline'));
            },
            { once: true },
          );
          window.addEventListener('finish-export', () => resolve({ failedIds: ids }), { once: true });
        });
      if (label === 'Suspend' && ids.length > 1) return { failedIds: [ids[1]] };
    },
  }));
  return (
    <ThemeProvider className="dm-ui">
      <main className="dm-container" style={{ paddingBlock: 12, minHeight: '100dvh' }}>
        <h1>Resources</h1>
        <DataTable
          label="Resources"
          columns={columns}
          workspaceKey={String(other)}
          permissionKey={JSON.stringify([locked, rotate])}
          getRowId={(row) => row.id}
          eligible={(row) => row.id !== 'b' && !(excluded && row.id === 'c')}
          {...(controlled && {
            selected: selection,
            onSelection: setSelection,
            view: { value: view, onChange: setView },
          })}
          actions={locked ? [] : actions}
          state={state === 'empty' ? undefined : state}
          onRetry={() => setState(undefined)}
          emptyAction={<button onClick={() => setState(undefined)}>Restore</button>}
          {...(server
            ? {
                rows: repeat ? rows.slice(0, 2) : rows.slice(query.page * 3, query.page * 3 + 3),
                query,
                total: 5,
                onQueryChange: setQuery,
              }
            : { rows: state === 'empty' ? [] : rows, pageSize: 3 })}
        />
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 20 }}>
          <button onClick={() => setControlled(true)}>Controlled</button>
          <button id="host-permission" onClick={() => setRotate(true)}>
            Rotate access
          </button>
          <button
            id="host-page"
            onClick={() => {
              setRepeat(true);
              setQuery({ ...query, page: 1 });
            }}
          >
            Repeat IDs
          </button>
          <button id="host-query" onClick={() => setQuery({ ...query, search: 'new' })}>
            Replace query
          </button>
          <button id="host-clear" onClick={() => setSelection([])}>
            Host clear
          </button>
          <button id="host-swap" onClick={() => setSelection((prev) => (prev.includes('a') ? ['c'] : ['a']))}>
            Host swap
          </button>
          <button onClick={() => setRowOnly(true)}>Row only</button>
          <button onClick={() => setDefer(true)}>Defer</button>
          <button onClick={() => setExcluded(true)}>Exclude c</button>
          <button onClick={() => setServer(true)}>Server</button>
          <button onClick={() => setLocked(!locked)}>Change permissions</button>
          <button onClick={() => setOther(!other)}>Switch space</button>
          {(['empty', 'loading', 'denied', 'error'] as const).map((value) => (
            <button key={value} onClick={() => setState(value)}>
              {value}
            </button>
          ))}
        </div>
        <output aria-label="Host selection">{selection.join(',')}</output>
        <output aria-label="Calls">{calls.join(';')}</output>
        <output aria-label="Query">
          {[query.page, query.sort?.field, query.sort?.direction, query.search]
            .filter((v) => v !== '')
            .join(':')}
        </output>
      </main>
    </ThemeProvider>
  );
}
