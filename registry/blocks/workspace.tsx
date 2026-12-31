'use client';
import { useId, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import {
  Button,
  DropdownMenu as Menu,
  ThemeProvider,
  AppShell,
  AppHeader,
  Container,
  SelectionBar,
  usePageSelection,
  useBulkActions,
  useViewState,
  type ViewOptions,
  type ViewState,
  useSidebarSize,
  type Theme,
  type CommandSearch,
} from '@darkmatter-ui/react';
import { BookOpen, Check, Columns3, ListTree, Monitor, Moon, Plus, Settings2, Sun } from 'lucide-react';
import { ViewToolbar, localRows } from './view-toolbar';
import { Sidebar, type Destination, type Space } from './sidebar';
import { CommandMenu, SearchResults, type Command } from './command-menu';
import { Inbox, type Message } from './inbox';
import { IssueBoard } from './issue-board';
import { IssueList } from './issue-list';
import { StatusPicker, type Draft, type Issue, type IssueActions } from './issue-tools';
import { creationStatus } from './record-fields';
import { RecordComposer } from './record-composer';
import { RecordInspector } from './record-inspector';
import { navigation, sampleIssues, sampleMessages, spaces, statuses } from './sample';

export type Host = IssueActions & {
  space: Space;
  spaces?: readonly Space[];
  onSpaceChange?: (id: string) => void;
  navigation: readonly Destination[];
  current: string;
  onNavigate: (id: string) => void;
  issues: readonly Issue[];
  selected: readonly string[];
  onSelection: (ids: string[]) => void;
  filter: string;
  onFilter: (query: string) => void;
  messages?: readonly Message[];
  onRead?: (id: string) => void;
  onArchive?: (id: string) => void;
  state?: 'loading' | 'error' | 'denied';
  onRetry?: () => void;
  permissionKey?: string;
  eligible?: (issue: Issue) => boolean;
  view?: ViewOptions;
  onOpen?: (issue: Issue) => void;
  renderChart?: (issue: Issue) => ReactNode;
  onLoadActivity?: (id: string) => void;
  loadingActivity?: boolean;
  renderDetails?: (issue: Issue) => ReactNode;
  commands?: readonly Command[];
  search?: CommandSearch<Command>;
};
export type WorkspaceProps = {
  host?: Host;
  docsHref?: string;
  storageKey?: string;
  shortcuts?: boolean;
  theme?: Theme;
  onThemeChange?: (theme: Theme) => void;
};

function Demo(props: WorkspaceProps) {
  const [space, setSpace] = useState(spaces[0]);
  const [data, setData] = useState(
    () => new Map(spaces.map((s) => [s.id, { issues: sampleIssues(s.id), messages: sampleMessages(s.id) }])),
  );
  const [current, navigate] = useState('all');
  const [selected, select] = useState<string[]>([]);
  const [filter, setFilter] = useState('');
  const sequence = useRef(149);
  const { issues, messages } = data.get(space.id)!;
  function update(next = { issues, messages }) {
    setData((prev) => new Map(prev).set(space.id, next));
  }
  function go(id: string) {
    navigate(id);
    setFilter('');
    select([]);
  }
  const subset = issues.filter((issue) =>
    current === 'mine'
      ? issue.assignee === 'MK'
      : current === 'platform'
        ? issue.labels?.includes('Platform')
        : current === 'saved'
          ? issue.priority === 'High'
          : true,
  );
  return (
    <Frame
      {...props}
      host={{
        space,
        spaces,
        onSpaceChange: (id) => {
          setSpace(spaces.find((s) => s.id === id)!);
          go('all');
        },
        navigation: navigation.map((item) =>
          item.id === 'inbox' ? { ...item, count: messages.filter((m) => m.unread).length } : item,
        ),
        current,
        onNavigate: go,
        issues: subset,
        statuses,
        view: { canShare: true },
        options: {
          allowWorkspaceLabels: true,
          project: ['Terrain viewer', 'Tide atlas'],
          milestone: ['Canvas controls', 'Preview'],
          assignee: ['MK', 'TW', 'RA', 'JS', 'NM'],
        },
        selected,
        onSelection: select,
        filter,
        onFilter: setFilter,
        onStatus: (ids, statusId) =>
          update({
            messages,
            issues: issues.map((issue) => (ids.includes(issue.id) ? { ...issue, statusId } : issue)),
          }),
        onEdit: (id, draft) =>
          update({
            messages,
            issues: issues.map((issue) => (issue.id === id ? { ...issue, ...draft } : issue)),
          }),
        onCreate: (draft) => {
          const issue: Issue = {
            id: `${space.id === 'relay' ? 'REL' : 'ORB'}-${sequence.current++}`,
            assignee: 'MK',
            priority: current === 'saved' ? 'High' : 'Normal',
            labels: current === 'platform' ? ['Platform'] : [],
            ...draft,
          };
          update({ messages, issues: [issue, ...issues] });
          // Keep the current query and parent inspector when adding a child.
          if (current === 'inbox') go('all');
        },
        messages,
        onRead: (id) =>
          update({ issues, messages: messages.map((m) => (m.id === id ? { ...m, unread: false } : m)) }),
        onArchive: (id) => update({ issues, messages: messages.filter((m) => m.id !== id) }),
      }}
    />
  );
}
export function Workspace(props: WorkspaceProps = {}) {
  return props.host ? <Frame {...props} host={props.host} /> : <Demo {...props} />;
}

const defaults: ViewState = {
  search: '',
  filters: { match: 'and', rules: [] },
  layout: 'list',
  group: 'status',
  visible: ['ids', 'people', 'labels'],
};
const fields = [
  { id: 'labels', label: 'Label', sortable: false },
  { id: 'priority', label: 'Priority' },
  { id: 'assignee', label: 'Assignee' },
  { id: 'status', label: 'Status' },
  { id: 'title', label: 'Title' },
  { id: 'id', label: 'ID' },
];
function Frame({
  host,
  docsHref,
  storageKey,
  shortcuts = true,
  theme: override,
  onThemeChange,
}: WorkspaceProps & { host: Host }) {
  const [localTheme, setTheme] = useState<Theme>('system');
  const theme = override ?? localTheme;
  const root = useRef<HTMLDivElement>(null);
  const previous = useRef<HTMLElement | null>(null);
  const detailTrigger = useRef<HTMLElement | null>(null);
  const mainId=useId();
  const size = useSidebarSize(storageKey ? `${storageKey}:${host.space.id}` : undefined);
  const [drawer, setDrawer] = useState(false);
  const [palette, setPalette] = useState(false);
  const [results, setResults] = useState<{ query: string; session: number }>();
  const searchOrigin = useRef<HTMLElement | null>(null);
  const returning = useRef(false);
  const [detail, setDetail] = useState<string>();
  const [editor, setEditor] = useState<{ id?: string }>();
  const drafts = useRef(new Map<string | undefined, Partial<Draft>>());
  const editorTrigger = useRef<HTMLElement | null>(null);
  const inbox = host.current === 'inbox' && !!host.messages;
  const valid = !host.state;
  const issues = valid ? host.issues : [];
  const identity = JSON.stringify([host.space.id, host.permissionKey]);
  const controller = useViewState(
    identity,
    defaults,
    {
      ...host.view,
      onChange: (next) => {
        if (next.search !== host.filter) host.onFilter(next.search);
        host.view?.onChange?.(next);
      },
    },
    { search: host.filter },
  );
  const state = controller.value;
  const board = state.layout === 'board';
  const setBoard = (enabled: boolean) => controller.change({ ...state, layout: enabled ? 'board' : 'list' });
  const display = {
    ids: state.visible.includes('ids'),
    people: state.visible.includes('people'),
    labels: state.visible.includes('labels'),
  };
  const filtered = !!(host.filter || state.filters.rules.length);
  const visible = localRows(
    issues,
    state,
    (issue, field) =>
      field === 'status'
        ? (host.statuses.find((s) => s.id === issue.statusId)?.label ?? 'Unmapped')
        : field === 'labels' ||
            field === 'priority' ||
            field === 'assignee' ||
            field === 'title' ||
            field === 'id'
          ? issue[field]
          : undefined,
    (issue) => `${issue.id} ${issue.title} ${issue.labels?.join(' ') ?? ''} ${issue.assignee ?? ''}`,
  );
  const scope = JSON.stringify([
    identity,
    host.statusScope,
    host.current,
    host.filter,
    state.filters,
    state.sort,
    host.state,
    inbox,
  ]);
  const eligible = inbox
    ? []
    : visible.filter((issue) => host.eligible?.(issue) !== false).map((issue) => issue.id);
  const { changed, selected, select } = usePageSelection(scope, eligible, host.selected, host.onSelection);
  const moves = host.onStatus
    ? host.statuses.map((status) => ({
        id: status.id,
        label: status.label,
        run: (ids: string[]) => host.onStatus?.(ids, status.id),
      }))
    : [];
  const authorized = issues.filter((issue) => host.eligible?.(issue) !== false).map((issue) => issue.id);
  const bulk = useBulkActions(scope, eligible, selected, select, moves, authorized);
  const onRowStatus = host.onStatus
    ? (ids: string[], status: string) => bulk.run(status, ids, 'row')
    : undefined;
  const onStatus = host.onStatus ? (ids: string[], status: string) => bulk.run(status, ids) : undefined;
  const active = issues.find((issue) => issue.id === detail);
  const editing = issues.find((issue) => issue.id === editor?.id);
  const location =
    results !== undefined
      ? 'Search'
      : (host.navigation.find((item) => item.id === host.current)?.label ?? host.space.name);
  const initialStatus = creationStatus(host.statuses);
  const creatingAllowed = valid && initialStatus && host.onCreate;
  function focus(target?: HTMLElement | null) {
    (target?.isConnected ? target : root.current)?.focus({ preventScroll: true });
  }
  function remember() {
    previous.current = document.activeElement as HTMLElement;
  }
  function search() {
    remember();
    setPalette(true);
  }
  function create() {
    editorTrigger.current = document.activeElement as HTMLElement;
    setEditor({});
  }
  function edit(issue: Issue, trigger: HTMLElement | null = document.activeElement as HTMLElement) {
    if (!host.onEdit || !authorized.includes(issue.id) || bulk.busy) return;
    editorTrigger.current = trigger;
    setEditor({ id: issue.id });
  }
  useLayoutEffect(() => {
    if (!returning.current || results !== undefined) return;
    returning.current = false;
    if (changed) return;
    // Results replace the list. Resolve its new nodes, not the detached invoker.
    const target = searchOrigin.current;
    searchOrigin.current = null;
    const rows = Array.from(root.current?.querySelectorAll<HTMLElement>('[data-issue]') ?? []);
    const original = target?.dataset.issue
      ? rows.find((row) => row.dataset.issue === target.dataset.issue)
      : target;
    if (original !== root.current && original?.isConnected && original.getClientRects().length) {
      original.focus();
      if (document.activeElement === original) return;
    }
    const fallback =
      rows[0] ??
      root.current?.querySelector<HTMLElement>('.dmx-mail button') ??
      root.current?.querySelector<HTMLElement>('.dmx-header h1');
    (fallback ?? root.current)?.focus();
  });
  function navigate(id: string) {
    setResults(undefined);
    setDetail(undefined);
    host.onNavigate(id);
    focus();
  }
  function open(issue: Issue) {
    if (host.onOpen) {
      host.onOpen(issue);
      return;
    }
    detailTrigger.current = document.activeElement as HTMLElement;
    setDetail(issue.id);
  }
  function focusIssue(id: string, otherwise?: HTMLElement | null) {
    const row = Array.from(root.current?.querySelectorAll<HTMLElement>('[data-issue]') ?? []).find(
      (el) => el.dataset.issue === id,
    );
    focus(row ?? otherwise);
  }
  useLayoutEffect(() => {
    if (changed) {
      setDetail(undefined);
      setPalette(false);
      setResults(undefined);
      setEditor(undefined);
    }
    if (detail && !active) setDetail(undefined);
    if (
      editor &&
      (editor.id === undefined ? !creatingAllowed : !host.onEdit || !authorized.includes(editor.id))
    )
      setEditor(undefined);
  });
  useEffect(() => {
    if (document.activeElement === document.body) focus();
  }, []);
  useLayoutEffect(() => {
    drafts.current.clear();
  }, [identity, host.state === 'denied']);
  const position = useRef<{ id: string; index: number } | undefined>(undefined);
  function rememberRow(id?: string) {
    const rows = root.current?.querySelectorAll<HTMLElement>('[data-issue]');
    const index = id === undefined ? -1 : Array.from(rows ?? []).findIndex((row) => row.dataset.issue === id);
    position.current = id !== undefined && index >= 0 ? { id, index } : undefined;
  }
  function recoverRow() {
    // A host update can remove the picker before or after menu dismissal.
    // Keep the same record when it moved; never undo a newer focus choice.
    if (!position.current || document.activeElement !== document.body) return;
    const { id, index } = position.current;
    position.current = undefined;
    const rows = Array.from(root.current?.querySelectorAll<HTMLElement>('[data-issue]') ?? []);
    const next = rows.find((row) => row.dataset.issue === id) ?? rows[Math.min(index, rows.length - 1)];
    focus(next ?? root.current?.querySelector('.dmx-quiet h2'));
  }
  useLayoutEffect(() => recoverRow());
  const view = {
    ...host,
    focusIssue: recoverRow,
    beforeMove: rememberRow,
    issues: visible,
    selected,
    display,
    group: state.group,
    activeId: detail,
    onOpen: open,
    onRequestEdit: host.onEdit ? edit : undefined,
    onSelection: select,
    onStatus: onRowStatus,
    statusScope: scope,
    statusManaged: true,
    onSelectionStatus: onStatus,
    busy: bulk.busy,
  };
  const commands: Command[] = [
    ...(valid ? (host.commands ?? []) : []),
    ...(onStatus && !bulk.busy && selected.length
      ? moves.map((status) => ({
          id: `status:${status.id}`,
          kind: 'Action' as const,
          label: `Move ${selected.length} to ${status.label}`,
          run: () => onStatus(selected, status.id),
        }))
      : []),
    ...host.navigation.map((item) => ({
      id: `page:${item.id}`,
      kind: 'Page' as const,
      label: item.label,
      run: () => navigate(item.id),
    })),
    ...(creatingAllowed
      ? [{ id: 'action:new', kind: 'Action' as const, label: 'New issue', run: create }]
      : []),
    ...issues.map((issue) => ({
      id: `issue:${issue.id}`,
      kind: 'Issue' as const,
      label: issue.title,
      hint: issue.id,
      run: () => open(issue),
    })),
  ];
  const searchProps = { commands, count: selected.length, search: valid ? host.search : undefined };
  const footer = (
    <>
      <Menu.Root>
        <Menu.Trigger asChild>
          <Button variant="ghost" aria-label="Preferences">
            <Settings2 size={16} />
            Preferences
          </Button>
        </Menu.Trigger>
        <Menu.Content align="start">
          <Menu.Label>Appearance</Menu.Label>
          {(['system', 'light', 'dark'] as const).map((value) => {
            const Icon = { system: Monitor, light: Sun, dark: Moon }[value];
            return (
              <Menu.Item
                key={value}
                onSelect={() => {
                  setTheme(value);
                  onThemeChange?.(value);
                }}
              >
                <Icon size={15} />
                {value[0].toUpperCase() + value.slice(1)}
                {theme === value && <Check size={14} />}
              </Menu.Item>
            );
          })}
        </Menu.Content>
      </Menu.Root>
      {docsHref && (
        <a className="dmx-docs" href={docsHref}>
          <BookOpen size={15} />
          Docs
        </a>
      )}
    </>
  );
  return (
    <ThemeProvider
      theme={theme}
      onThemeChange={value=>{setTheme(value);onThemeChange?.(value)}}
      ref={root}
      tabIndex={-1}
      className="dmx-root dm-ui"
      data-pinned={size.pinned}
      onFocusCapture={(event) => {
        const target = event.target as HTMLElement;
        if (target.closest('[role=menu]')) return;
        rememberRow(target.dataset.issue);
      }}
      onKeyDown={(event) => {
        const target = event.target as HTMLElement;
        if (
          !shortcuts ||
          event.defaultPrevented ||
          event.nativeEvent.isComposing ||
          event.nativeEvent.keyCode === 229 ||
          event.repeat ||
          event.altKey ||
          event.shiftKey ||
          target.closest(
            'input,textarea,select,[contenteditable]:not([contenteditable=false]),[role=menu],[role=dialog]',
          ) ||
          palette ||
          drawer ||
          editor
        )
          return;
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
          event.preventDefault();
          search();
        }
      }}
    >
      <AppShell mainId={mainId} mainClassName="dmx-panel" sidebar={<Sidebar
        key={host.space.id}
        items={host.navigation}
        current={results === undefined ? host.current : ''}
        onNavigate={navigate}
        spaces={host.onSpaceChange && host.spaces ? host.spaces : [host.space]}
        space={host.space.id}
        onSpaceChange={(id) => host.onSpaceChange?.(id)}
        onSearch={search}
        onCreate={creatingAllowed ? create : undefined}
        shortcuts={shortcuts && !editor && !palette}
        size={size}
        drawer={drawer}
        onDrawerChange={setDrawer}
        footer={footer}
      />} header={results === undefined && !inbox && valid ? (
          <ViewToolbar
            key={identity}
            controller={controller}
            label="issues"
            fields={fields}
            properties={[
              { id: 'ids', label: 'IDs' },
              { id: 'people', label: 'people' },
              { id: 'labels', label: 'labels' },
            ]}
            grouping={fields.filter((field) => ['status', 'assignee', 'priority'].includes(field.id))}
            quick={[
              { label: 'High priority', condition: { field: 'priority', operator: 'is', value: 'High' } },
            ]}
            leading={
              <>
                <h1 tabIndex={-1}>{location}</h1>
                <div className="dmx-modes" role="group" aria-label="Layout">
                  <Button
                    variant="ghost"
                    aria-label="List"
                    aria-pressed={!board}
                    onClick={() => setBoard(false)}
                  >
                    <ListTree size={14} />
                    <span>List</span>
                  </Button>
                  <Button
                    variant="ghost"
                    aria-label="Board"
                    aria-pressed={board}
                    onClick={() => setBoard(true)}
                  >
                    <Columns3 size={14} />
                    <span>Board</span>
                  </Button>
                </div>
              </>
            }
            trailing={
              <>
                {creatingAllowed && (
                  <Button aria-label="New" variant="primary" onClick={create}>
                    <Plus size={15} />
                    <span>New</span>
                  </Button>
                )}
              </>
            }
          />
        ) : (
          <AppHeader className="dmx-header">
            <h1 tabIndex={-1}>{location}</h1>
            {results !== undefined && (
              <Button
                variant="ghost"
                onClick={() => {
                  returning.current = true;
                  setResults(undefined);
                }}
              >
                Back
              </Button>
            )}
          </AppHeader>
        )}>
        <Container className="dmx-workspace-page">
          {!valid ? (
            <div className="dmx-quiet" role="status">
              {host.state === 'denied'
                ? 'Access denied'
                : host.state === 'loading'
                  ? 'Loading…'
                  : 'Could not load issues'}
              {host.state === 'error' && host.onRetry && <Button onClick={host.onRetry}>Retry</Button>}
            </div>
          ) : results !== undefined ? (
            <SearchResults key={results.session} {...searchProps} initialQuery={results.query} />
          ) : inbox ? (
            <Inbox key={identity} messages={host.messages!} onRead={host.onRead} onArchive={host.onArchive} />
          ) : (
            <>
              {!visible.length && (!board || filtered) ? (
                <div className="dmx-quiet">
                  <h2 tabIndex={-1}>{filtered ? 'No matches' : 'No issues yet'}</h2>
                  {filtered ? (
                    <Button
                      onClick={() => {
                        controller.clear();
                        focus();
                      }}
                    >
                      Reset filters
                    </Button>
                  ) : (
                    creatingAllowed && <Button onClick={create}>Create the first issue</Button>
                  )}
                </div>
              ) : board ? (
                <IssueBoard key={identity} {...view} />
              ) : (
                <IssueList key={identity} {...view} />
              )}
              {!!selected.length && (
                <SelectionBar
                  count={selected.length}
                  busy={bulk.busy}
                  retry={bulk.retry?.origin === 'bulk' ? bulk.retry : undefined}
                  onClear={() => {
                    select([]);
                    focusIssue(selected[0]);
                  }}
                >
                  {onStatus && !bulk.busy && (
                    <StatusPicker statuses={host.statuses} onStatus={onStatus} ids={selected} />
                  )}
                </SelectionBar>
              )}
            </>
          )}
          {bulk.retry?.origin === 'row' && (
            <div role="alert" className="dmx-line">
              Status change failed for {bulk.retry.ids[0]}.
              <Button onClick={bulk.retry.run}>Retry 1 failed</Button>
            </div>
          )}
        </Container>
      </AppShell>
      <CommandMenu
        key={JSON.stringify([scope, selected])}
        {...searchProps}
        open={palette && !changed}
        onOpenChange={setPalette}
        onExpand={(query) => {
          if (results === undefined) searchOrigin.current = previous.current;
          setResults((last) => ({ query, session: (last?.session ?? 0) + 1 }));
        }}
        restoreFocus={() => focus(previous.current)}
      />
      {active && !changed && (
        <RecordInspector
          issue={active}
          issues={issues}
          onOpen={open}
          onRequestEdit={host.onEdit && authorized.includes(active.id) ? edit : undefined}
          renderChart={host.renderChart}
          onLoadMore={host.onLoadActivity}
          loading={host.loadingActivity}
          actions={{
            ...host,
            busy: bulk.busy,
            statusManaged: true,
            onCreate: authorized.includes(active.id) ? host.onCreate : undefined,
            onStatus: authorized.includes(active.id) ? onRowStatus : undefined,
          }}
          close={() => setDetail(undefined)}
          restoreFocus={() => focusIssue(active.id, detailTrigger.current)}
          render={host.renderDetails}
        />
      )}
      {editor &&
        !changed &&
        (editor.id === undefined
          ? creatingAllowed
          : editing && host.onEdit && authorized.includes(editing.id)) && (
          <RecordComposer
            key={JSON.stringify([identity, editor.id])}
            issues={issues}
            statuses={host.statuses}
            options={host.options}
            editId={editor.id}
            initial={editing ? editable(editing) : { title: '', statusId: initialStatus! }}
            savedChanges={drafts.current.get(editor.id)}
            onSave={editing ? (draft) => host.onEdit!(editing.id, draft) : host.onCreate!}
            onSaveDraft={(_, changes) => {
              drafts.current.set(editor.id, changes);
            }}
            onClearDraft={() => {
              drafts.current.delete(editor.id);
            }}
            onClose={() => setEditor(undefined)}
            restoreFocus={() => {
              const trigger = editorTrigger.current;
              if (trigger?.isConnected) focus(trigger);
              else if (editing) focusIssue(editing.id);
              else focus();
            }}
          />
        )}
    </ThemeProvider>
  );
}

function editable({ id: _id, activity: _activity, ...draft }: Issue): Draft {
  return draft;
}
