'use client';
import { primaryOnly, useDropTarget } from './drag';
import {
  DndContext, MouseSensor, TouchSensor, pointerWithin,
  useDraggable, useDroppable, useSensor, useSensors,
} from '@dnd-kit/core';
import { useId, Fragment, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import {
  Button,
  Checkbox,
  Dialog,
  DropdownMenu as Menu,
  IconButton,
  SelectionBar,
  useBulkActions,
  usePageSelection,
  usePaneResize,
  useViewState,
  type ActionIntent,
  type SelectionAction,
  type ViewOptions,
  type ViewQuery,
  type ViewState,
} from '@darkmatter-ui/react';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Ellipsis } from 'lucide-react';
import {
  localRows,
  ViewToolbar,
  type FieldValue,
  type ViewField,
  type ViewToolbarProps,
} from './view-toolbar';

export type TableQuery = ViewQuery & { page: number; pageSize: number };
export type ResourceAction = SelectionAction;
export type Column<T> = ViewField & {
  value: (row: T) => FieldValue;
  render?: (row: T) => ReactNode;
  width?: number;
};
type Paging =
  | { pageSize?: number; query?: never; total?: never; onQueryChange?: never }
  | { pageSize?: never; query: TableQuery; total: number; onQueryChange: (query: TableQuery) => void };
export type DataTableProps<T> = Paging & {
  label: string;
  rows: readonly T[];
  columns: readonly Column<T>[];
  getRowId: (row: T) => string;
  workspaceKey: string;
  permissionKey?: string;
  eligible?: (row: T) => boolean;
  selected?: readonly string[];
  onSelection?: (ids: string[]) => void;
  actions?: readonly ResourceAction[];
  quick?: ViewToolbarProps['quick'];
  view?: ViewOptions;
  state?: 'loading' | 'error' | 'denied';
  onRetry?: () => void;
  emptyAction?: ReactNode;
  trailing?: ReactNode;
  renderDetail?: (row: T) => ReactNode;
  resetExternalFilters?: () => void;
};

// Native focus scrolling can stop with a row underneath the sticky header.
function revealFocus(panel: HTMLElement, target: HTMLElement) {
  if (target === panel || !panel.contains(target) || !target.matches(':focus-visible')) return;
  const header = panel.querySelector('thead');
  const bounds = panel.getBoundingClientRect();
  const control = target.getBoundingClientRect();
  const css = getComputedStyle(target);
  const ring = Math.max(0, parseFloat(css.outlineWidth) + parseFloat(css.outlineOffset));
  const x = bounds.left + panel.clientLeft;
  const y = bounds.top + panel.clientTop;
  const top = header && !header.contains(target) ? header.getBoundingClientRect().bottom : y;
  function delta(start: number, end: number, min: number, max: number) {
    if (start - ring < min) return Math.floor(start - ring - min);
    return Math.max(0, Math.ceil(end + ring - max));
  }
  panel.scrollBy({
    left: delta(control.left, control.right, x, x + panel.clientWidth),
    top: delta(control.top, control.bottom, top, y + panel.clientHeight),
  });
}

function Header<T>({
  column,
  view,
  change,
}: {
  column: Column<T>;
  view: ViewState;
  change: (view: ViewState) => void;
}) {
  const { id, label, sortable } = column;
  const { setNodeRef, listeners, isDragging } = useDraggable({ id });
  const drop = useDroppable({ id });
  const direction = view.sort?.field === id ? view.sort.direction : undefined;
  const Icon = direction === 'asc' ? ArrowUp : direction === 'desc' ? ArrowDown : ArrowUpDown;
  const initial = column.width ?? 180;
  const resize = usePaneResize(view.widths?.[id] ?? initial, { min: 96, max: 640, initial }, (size) =>
    change({ ...view, widths: { ...view.widths, [id]: size } }),
  );
  return (
    <th
      ref={drop.setNodeRef}
      data-dmx-drop={id}
      data-drop-target={(drop.isOver && !isDragging) || undefined}
      data-dragging={isDragging || undefined}
      scope="col"
      style={{ width: resize.width }}
      aria-sort={!direction ? undefined : direction === 'asc' ? 'ascending' : 'descending'}
    >
      {sortable === false ? (
        <span ref={setNodeRef} {...primaryOnly(listeners)} data-draggable="true">{label}</span>
      ) : (
        <Button
          ref={setNodeRef}
          {...primaryOnly(listeners)}
          data-draggable="true"
          aria-label={`Sort ${label}`}
          variant="ghost"
          onClick={() =>
            change({
              ...view,
              sort: { field: id, direction: direction === 'asc' ? 'desc' : 'asc' },
            })
          }
        >
          {label}
          <Icon size={13} />
        </Button>
      )}
      <span className="dmx-resize" aria-label={`Resize ${label}`} {...resize.divider} />
    </th>
  );
}

function queryKey({ search, filters, sort }: ViewQuery) {
  return JSON.stringify([search, filters, sort]);
}

export function DataTable<T>(props: DataTableProps<T>) {
  const { label, columns, getRowId, query, state, actions = [], eligible, view } = props;
  const ids = columns.map((column) => column.id);
  const identity = JSON.stringify([props.workspaceKey, props.permissionKey, !!query]);
  const [localPage, setPage] = useState(0);
  const pageSize = query?.pageSize ?? props.pageSize ?? 25;
  const previous = useRef(identity);
  const defaults: ViewState = {
    layout: 'table',
    group: '',
    visible: ids,
    order: ids,
    search: '',
    filters: { match: 'and', rules: [] },
  };
  const controller = useViewState(
    identity,
    defaults,
    {
      ...view,
      onChange: (next) => {
        view?.onChange?.(next);
        if (queryKey(next) === queryKey(controller.value)) return;
        if (query) {
          const { search, filters, sort } = next;
          props.onQueryChange({ page: 0, pageSize, search, filters, sort });
        } else setPage(0);
      },
    },
    query && { search: query.search, filters: query.filters, sort: query.sort },
  );
  const { value, change } = controller;
  const ordered = (value.order ?? ids).flatMap((id) =>
    columns.filter((c) => c.id === id && value.visible.includes(id)),
  );
  const shown = ordered.length ? ordered : columns;
  const dragId = useId();
  const release = useDropTarget(identity, (source, destination) => {
    if (!destination || source === destination) return;
    const order = [...(value.order ?? ids)];
    const from = order.indexOf(source);
    const to = order.indexOf(destination);
    if (from < 0 || to < 0 || !shown.some((column) => column.id === source) ||
        !shown.some((column) => column.id === destination)) return;
    order.splice(to, 0, ...order.splice(from, 1));
    change({ ...value, order });
  });
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 6 } }),
  );
  const available = state ? [] : props.rows;
  const matching = query
    ? available
    : localRows(
        available,
        value,
        (row, field) => columns.find((c) => c.id === field)?.value(row),
        (row) => columns.map((c) => c.value(row)).join(' '),
      );
  const total = props.total ?? matching.length;
  const last = Math.max(0, Math.ceil(total / pageSize) - 1);
  const page = query?.page ?? (previous.current === identity ? Math.min(localPage, last) : 0);
  useLayoutEffect(() => {
    previous.current = identity;
    if (!query && localPage !== page) setPage(page);
  }, [identity, query, localPage, page]);
  const start = page * pageSize;
  const rows = query ? matching : matching.slice(start, start + pageSize);
  function navigate(page: number) {
    if (query) props.onQueryChange({ ...query, page });
    else setPage(page);
  }
  const rowActions = actions.filter((a) => a.placement !== 'bulk');
  const bulkActions = actions.filter((a) => a.placement !== 'row');
  const selectable = !!(bulkActions.length || props.onSelection);
  const allowed = rows.filter((row) => eligible?.(row) !== false).map(getRowId);
  const scope = JSON.stringify([identity, state, page, pageSize, queryKey(value)]);
  const [local, setLocal] = useState<string[]>([]);
  const { selected, select, checked } = usePageSelection(
    scope,
    selectable ? allowed : [],
    props.selected ?? local,
    (ids) => {
      if (!props.selected) setLocal(ids);
      props.onSelection?.(ids);
    },
  );
  const bulk = useBulkActions(scope, allowed, selected, select, actions);
  const [pending, setPending] = useState<{
    action: string;
    ids: string[];
    scope: string;
    intent: ActionIntent;
  }>();
  const confirmation =
    pending?.scope === scope && bulk.canRun(pending.action, pending.ids, pending.intent)
      ? actions.find((a) => a.id === pending.action && a.destructive)
      : undefined;
  useLayoutEffect(() => {
    if (pending && !confirmation) setPending(undefined);
  }, [pending, confirmation]);
  const root = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLElement | null>(null);
  function request(action: ResourceAction, ids: string[], intent: ActionIntent) {
    if (!action.destructive) return void bulk.run(action.id, ids, intent);
    trigger.current = document.activeElement as HTMLElement;
    setPending({ action: action.id, ids, scope, intent });
  }
  const retry = bulk.retry;
  const retryAction = actions.find((action) => action.id === retry?.action);
  const filtered = !!(value.search || value.filters.rules.length);
  const noun = label.toLowerCase();
  return (
    <section ref={root} className="dmx-resource dm-ui" tabIndex={-1} aria-label={label}>
      {state ? (
        <div role="status" className="dmx-quiet">
          {state === 'denied' ? 'Access denied' : state === 'loading' ? 'Loading…' : `Could not load ${noun}`}
          {state === 'error' && props.onRetry && <Button onClick={props.onRetry}>Retry</Button>}
        </div>
      ) : (
        <>
          <ViewToolbar
            key={`toolbar:${identity}`}
            label={noun}
            fields={columns}
            properties={columns}
            controller={controller}
            quick={props.quick}
            trailing={props.trailing}
            leading={<strong>{label}</strong>}
          />
          {!rows.length ? (
            <div className="dmx-quiet" role="status">
              {filtered || props.resetExternalFilters ? (
                <>
                  No matches
                  <Button
                    onClick={() => {
                      controller.clear();
                      props.resetExternalFilters?.();
                    }}
                  >
                    Reset filters
                  </Button>
                </>
              ) : (
                <>
                  No {noun} yet{props.emptyAction}
                </>
              )}
            </div>
          ) : (
            <DndContext
              key={`columns:${identity}`}
              id={dragId}
              sensors={sensors}
              collisionDetection={(args) => {
                // Bounding boxes alone include content clipped behind adjacent workspaces.
                const point = args.pointerCoordinates;
                if (!point) return [];
                const hit = document.elementFromPoint(point.x, point.y);
                return pointerWithin(args).filter(({ id }) =>
                  args.droppableContainers.find((target) => target.id === id)?.node.current?.contains(hit),
                );
              }}
              onDragStart={({ active, activatorEvent }) => release.start(activatorEvent, String(active.id))}
              onDragCancel={release.clear}
            >
              <div
                data-dmx-drag-root=""
                className="dmx-scroll"
                role="region"
                aria-label={`Scroll ${noun}`}
                tabIndex={0}
                onFocus={({ target, currentTarget }) => revealFocus(currentTarget, target)}
              >
                <table aria-label={label}>
                  <thead>
                    <tr>
                      {selectable && (
                        <th scope="col" className="dmx-fixed">
                          <Checkbox
                            aria-label="Select page"
                            disabled={!allowed.length || bulk.busy}
                            checked={checked}
                            onCheckedChange={(on) => select(on ? allowed : [])}
                          />
                        </th>
                      )}
                      {shown.map((column) => (
                        <Header key={column.id} column={column} view={value} change={change} />
                      ))}
                      {!!rowActions.length && (
                        <th scope="col" className="dmx-fixed">
                          <span className="dmx-sr">Actions</span>
                        </th>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row) => {
                      const id = getRowId(row);
                      const on = selected.includes(id);
                      const disabled = !allowed.includes(id) || bulk.busy;
                      const detail = props.renderDetail?.(row);
                      return (
                        <Fragment key={id}>
                          <tr data-checked={on || undefined}>
                            {selectable && (
                              <td>
                                <Checkbox
                                  aria-label={`Select ${id}`}
                                  disabled={disabled}
                                  checked={on}
                                  onCheckedChange={(value) =>
                                    select(value ? [...selected, id] : selected.filter((key) => key !== id))
                                  }
                                />
                              </td>
                            )}
                            {shown.map((column) => (
                              <td key={column.id}>
                                {column.render ? column.render(row) : String(column.value(row) ?? '')}
                              </td>
                            ))}
                            {!!rowActions.length && (
                              <td className="dmx-actions-cell">
                                <Menu.Root key={scope}>
                                  <Menu.Trigger asChild>
                                    <IconButton label={`Actions for ${id}`} disabled={disabled}>
                                      <Ellipsis size={15} />
                                    </IconButton>
                                  </Menu.Trigger>
                                  <Menu.Content align="end" aria-label={`Actions for ${id}`}>
                                    {rowActions.map((action) => (
                                      <Menu.Item key={action.id} onSelect={() => request(action, [id], 'row')}>
                                        {action.label}
                                      </Menu.Item>
                                    ))}
                                  </Menu.Content>
                                </Menu.Root>
                              </td>
                            )}
                          </tr>
                          {detail && (
                            <tr className="dmx-expanded">
                              <td colSpan={shown.length + Number(selectable) + Number(!!rowActions.length)}>
                                {detail}
                              </td>
                            </tr>
                          )}
                        </Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </DndContext>
          )}
          {retry?.origin === 'row' && retryAction && (
            <div className="dmx-line" role="alert">
              {retryAction.label} failed for {retry.ids[0]}.
              <Button onClick={() => request(retryAction, retry.ids, 'retry')}>Retry 1 failed</Button>
            </div>
          )}
          {!!selected.length && (
            <SelectionBar
              count={selected.length}
              busy={bulk.busy}
              retry={
                retry?.origin === 'bulk' && retryAction
                  ? { count: retry.count, run: () => request(retryAction, retry.ids, 'retry') }
                  : undefined
              }
              onClear={() => {
                select([]);
                root.current?.focus();
              }}
            >
              {bulkActions.map((action) => (
                <Button
                  key={action.id}
                  disabled={bulk.busy}
                  onClick={() => request(action, selected, 'bulk')}
                >
                  {action.label} {selected.length}
                </Button>
              ))}
            </SelectionBar>
          )}
          {!!total && (
            <footer className="dmx-paging">
              <span role="status">
                {rows.length ? start + 1 : 0}–{start + rows.length} of {total}
              </span>
              <IconButton label="Previous page" disabled={!page} onClick={() => navigate(page - 1)}>
                <ChevronLeft size={15} />
              </IconButton>
              <IconButton label="Next page" disabled={page >= last} onClick={() => navigate(page + 1)}>
                <ChevronRight size={15} />
              </IconButton>
            </footer>
          )}
          {pending && confirmation && (
            <Dialog.Root
              open
              onOpenChange={(open) => {
                if (!open) setPending(undefined);
              }}
            >
              <Dialog.Content
                aria-describedby={undefined}
                onCloseAutoFocus={(event) => {
                  event.preventDefault();
                  (trigger.current?.isConnected ? trigger.current : root.current)?.focus();
                }}
              >
                <Dialog.Title>
                  {confirmation.label} {pending.ids.length}?
                </Dialog.Title>
                <div className="dmx-line">
                  <Button onClick={() => setPending(undefined)}>Cancel</Button>
                  <Button
                    variant="danger"
                    onClick={() => {
                      setPending(undefined);
                      void bulk.run(confirmation.id, pending.ids, pending.intent);
                    }}
                  >
                    Confirm
                  </Button>
                </div>
              </Dialog.Content>
            </Dialog.Root>
          )}
        </>
      )}
    </section>
  );
}
