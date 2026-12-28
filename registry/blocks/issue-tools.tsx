'use client';
import { primaryOnly, useDropTarget } from './drag';
import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import {
  DndContext, DragOverlay, MouseSensor, TouchSensor, pointerWithin,
  useDraggable, useDroppable, useSensor, useSensors, type Modifier,
} from '@dnd-kit/core';
import { Avatar, Checkbox, DropdownMenu as Menu, IconButton } from '@darkmatter-ui/react';
import { CornerDownRight, Ellipsis, Plus } from 'lucide-react';
import {
  creationStatus,
  useRecordStatus,
  Glyph,
  StatusPicker,
  unmapped,
  type Issue,
  type Status,
  type IssueActions,
} from './record-fields';
import { CreateIssue } from './record-composer';
export { CreateIssue } from './record-composer';
export { RecordInspector as IssueDetails } from './record-inspector';
export { Glyph, StatusPicker, type Issue, type Status, type Draft, type IssueActions } from './record-fields';

export type Display = { ids: boolean; labels: boolean; people: boolean };
export type ViewProps = IssueActions & {
  onRequestEdit?: (issue: Issue, trigger: HTMLElement | null) => void;
  beforeMove?: (id: string) => void;
  focusIssue?: (id: string) => void;
  issues: readonly Issue[];
  selected: readonly string[];
  onSelection: (ids: string[]) => void;
  onOpen: (issue: Issue) => void;
  display: Display;
  activeId?: string;
  group?: string;
  onSelectionStatus?: IssueActions['onStatus'];
  eligible?: (issue: Issue) => boolean;
};
export function useIssueView(input: ViewProps) {
  const eligible = input.issues.filter((issue) => input.eligible?.(issue) !== false).map((issue) => issue.id);
  // Standalone hosts may retain disabled, duplicate or off-page IDs. Derive
  // one selection for both the UI and dispatcher without writing to the host.
  const allowed = new Set(eligible);
  const selected = [...new Set(input.selected)].filter((id) => allowed.has(id));
  const view = { ...input, selected };
  const { feedback, ...status } = useRecordStatus(view, eligible, view);
  return { view: { ...view, ...status }, feedback };
}
export function groups(issues: readonly Issue[], statuses: readonly Status[]) {
  const known = new Set(statuses.map((s) => s.id));
  const other = issues.filter((issue) => !known.has(issue.statusId));
  const ordered = statuses.map((status) => ({
    status,
    rows: issues.filter((issue) => issue.statusId === status.id),
  }));
  return other.length ? [...ordered, { status: unmapped, rows: other }] : ordered;
}
// Keep the small cue beside the contact point, not at the far edge of a wide row.
const besidePointer: Modifier = ({ transform, activatorEvent, activeNodeRect }) => {
  if (!activeNodeRect || !activatorEvent) return transform;
  const point = 'touches' in activatorEvent
    ? (activatorEvent as TouchEvent).touches[0]
    : (activatorEvent as MouseEvent);
  return {
    ...transform,
    x: transform.x + point.clientX - activeNodeRect.left + 12,
    y: transform.y + point.clientY - activeNodeRect.top + 12,
  };
};

function statusIntent(view: ViewProps, id: string) {
  const checked = view.selected.includes(id);
  return {
    ids: checked ? [...view.selected] : [id],
    move: checked ? (view.onSelectionStatus ?? view.onStatus) : view.onStatus,
  };
}

export function IssueDrag({ view, children }: { view: ViewProps; children: ReactNode }) {
  const dragId = useId();
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 6 } }),
  );
  const pending = useRef<string | undefined>(undefined);
  const [dragCount, setDragCount] = useState<number>();
  // Never reinterpret a pending bulk drag as a different selection or a row action.
  const scope = JSON.stringify([
    view.statusScope, view.group, view.selected, view.statuses.map((s) => s.id),
    view.issues.map((issue) => [issue.id, issue.statusId, view.eligible?.(issue) !== false]),
    !!view.onStatus, !!view.busy,
  ]);
  const release = useDropTarget(scope, (id, destination) => {
    setDragCount(undefined);
    if (!destination || pending.current !== scope || view.busy || !view.onStatus) return;
    const status = view.statuses.find((s) => s.id === destination);
    const source = view.issues.find((issue) => issue.id === id);
    if (!status || !source || view.eligible?.(source) === false) return;
    const { ids, move } = statusIntent(view, source.id);
    const targets = new Set(ids);
    if (!view.issues.some((issue) => targets.has(issue.id) && issue.statusId !== status.id)) return;
    view.beforeMove?.(source.id);
    move?.(ids, status.id);
    view.focusIssue?.(source.id);
  });
  useLayoutEffect(() => {
    setDragCount(undefined);
    return () => { pending.current = undefined; };
  }, [scope]);
  return (
    <DndContext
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
      onDragPending={({ offset }) => {
        // Capture at contact, not after the touch delay or mouse threshold.
        if (!offset) pending.current = scope;
      }}
      onDragStart={({ active, activatorEvent }) => {
        if (pending.current !== scope) return;
        const id = String(active.id);
        release.start(activatorEvent, id);
        setDragCount(statusIntent(view, id).ids.length);
      }}
      onDragCancel={() => {
        release.clear();
        setDragCount(undefined);
      }}
    >
      {children}
      <DragOverlay dropAnimation={null} modifiers={[besidePointer]} style={{ pointerEvents: 'none' }}>
        {dragCount && (
          <span className="dmx-drag-cue dm-ui" aria-hidden="true">
            {dragCount} {dragCount === 1 ? 'issue' : 'issues'}
          </span>
        )}
      </DragOverlay>
    </DndContext>
  );
}

export function StatusGroup({ status, card, children }: { status: Status; card?: boolean; children: ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id: status.id, disabled: !status.id });
  return (
    <section
      ref={setNodeRef}
      aria-label={status.label}
      className={card ? 'dmx-column' : undefined}
      data-dmx-drop={status.id || undefined}
      data-column={card ? '' : undefined}
      data-drop-target={isOver || undefined}
    >
      {children}
    </section>
  );
}

export function AddIssue({
  status,
  onCreate,
  expand,
}: {
  status: Status;
  onCreate: NonNullable<IssueActions['onCreate']>;
  expand?: () => void;
}) {
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <>
      <IconButton
        ref={trigger}
        label={`Add to ${status.label}`}
        disabled={saving}
        onClick={() => {
          expand?.();
          setAdding(!adding);
        }}
      >
        <Plus size={16} />
      </IconButton>
      {adding && (
        <CreateIssue
          draft={{ statusId: status.id }}
          onCreate={onCreate}
          onSavingChange={setSaving}
          onClose={() => {
            setAdding(false);
            requestAnimationFrame(() => trigger.current?.focus());
          }}
        />
      )}
    </>
  );
}
function Metadata({ issue, display }: { issue: Issue; display: Display }) {
  return (
    <span className="dmx-meta">
      {display.labels &&
        issue.labels?.map((label) => (
          <span className="dmx-tag" key={label}>
            {label}
          </span>
        ))}
      {display.people && issue.assignee && (
        <Avatar.Root className="dmx-person">
          <Avatar.Fallback>{issue.assignee}</Avatar.Fallback>
        </Avatar.Root>
      )}
    </span>
  );
}
export function IssueRow({
  issue,
  view,
  card = false,
  child = false,
}: {
  issue: Issue;
  view: ViewProps;
  card?: boolean;
  child?: boolean;
}) {
  const { selected, onSelection, onOpen, display, onCreate } = view;
  const childStatus = creationStatus(view.statuses, issue.statusId);
  const checked = selected.includes(issue.id);
  const allowed = view.eligible?.(issue) !== false;
  const [adding, setAdding] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const changed = useRef(false);
  const action = useRef<HTMLButtonElement>(null);
  const opened = useRef(false);
  const { ids, move } = statusIntent(view, issue.id);
  const disabled = !allowed || !view.onStatus || !!view.busy || !view.statuses.length ||
    (!card && view.group !== undefined && view.group !== 'status');
  const { listeners, setNodeRef, isDragging } = useDraggable({ id: issue.id, disabled });
  return (
    <div
      className={card ? 'dmx-card' : 'dmx-row'}
      data-checked={checked || undefined}
      data-active={view.activeId === issue.id || undefined}
      data-child={child || undefined}
    >
      <Checkbox
        aria-label={`Select ${issue.id}`}
        checked={checked}
        disabled={!allowed || view.busy}
        onCheckedChange={(value) =>
          onSelection(value ? [...selected, issue.id] : selected.filter((id) => id !== issue.id))
        }
      />
      {child && <CornerDownRight size={14} />}
      <StatusPicker
        {...view}
        onStatus={
          allowed && view.onStatus
            ? (ids, status) => {
                view.beforeMove?.(issue.id);
                return view.onStatus?.(ids, status);
              }
            : undefined
        }
        ids={[issue.id]}
        statusId={issue.statusId}
        compact
        afterMove={view.focusIssue ? () => view.focusIssue?.(issue.id) : undefined}
      />
      <button
        type="button"
        {...primaryOnly(listeners)}
        ref={(node) => {
          opener.current = node;
          setNodeRef(node);
        }}
        data-draggable={!disabled || undefined}
        data-dragging={isDragging || undefined}
        data-issue={issue.id}
        className="dmx-open"
        onClick={() => onOpen(issue)}
      >
        <span className="dmx-sr">Open </span>
        <span className={display.ids ? 'dmx-id' : 'dmx-sr'}>{issue.id}</span>
        <span>{issue.title}</span>
        <Metadata issue={issue} display={display} />
      </button>
      <Menu.Root>
        <Menu.Trigger asChild>
          <IconButton ref={action} label={`Actions for ${issue.id}`} className="dmx-actions">
            <Ellipsis size={15} />
          </IconButton>
        </Menu.Trigger>
        <Menu.Content
          align="end"
          onCloseAutoFocus={(event) => {
            if (adding || opened.current) event.preventDefault();
            opened.current = false;
            if (changed.current && view.focusIssue) {
              event.preventDefault();
              view.focusIssue(issue.id);
            }
            changed.current = false;
          }}
        >
          <Menu.Item onSelect={() => onOpen(issue)}>Open details</Menu.Item>
          {allowed && view.onRequestEdit && (
            <Menu.Item
              disabled={view.busy}
              onSelect={() => {
                opened.current = true;
                view.onRequestEdit?.(issue, action.current);
              }}
            >
              Edit issue
            </Menu.Item>
          )}
          {allowed && childStatus && onCreate && (
            <Menu.Item onSelect={() => setAdding(true)}>Add child</Menu.Item>
          )}
          {allowed && view.onStatus && (
            <>
              <Menu.Separator />
              <Menu.Label>Change status · {ids.length} selected</Menu.Label>
              {view.statuses.map((s) => (
                <Menu.Item
                  key={s.id}
                  disabled={view.busy}
                  onSelect={() => {
                    view.beforeMove?.(issue.id);
                    changed.current = true;
                    move?.(ids, s.id);
                  }}
                >
                  <Glyph status={s} />
                  {s.label}
                </Menu.Item>
              ))}
            </>
          )}
        </Menu.Content>
      </Menu.Root>
      {allowed && childStatus && adding && onCreate && (
        <CreateIssue
          draft={{ parentId: issue.id, statusId: childStatus }}
          onCreate={onCreate}
          onClose={() => {
            setAdding(false);
            opener.current?.focus();
          }}
        />
      )}
    </div>
  );
}

// Navigate only from row buttons, not property pickers, inputs or menus.
export function moveIssue(event: KeyboardEvent<HTMLElement>) {
  const target = event.target as HTMLElement;
  if (!target.matches('[data-issue],[data-empty]') || event.defaultPrevented) return;
  const columns = Array.from(event.currentTarget.querySelectorAll('[data-column]'));
  const column = target.closest('[data-column]');
  const rows = Array.from(
    (column ?? event.currentTarget).querySelectorAll<HTMLElement>('[data-issue],[data-empty]'),
  );
  const index = rows.indexOf(target);
  let next: HTMLElement | undefined;
  if (event.key === 'ArrowUp' || event.key === 'ArrowDown')
    next = rows[index + (event.key === 'ArrowUp' ? -1 : 1)];
  else if (column && (event.key === 'ArrowRight' || event.key === 'ArrowLeft')) {
    const adjacent = columns[columns.indexOf(column) + (event.key === 'ArrowLeft' ? -1 : 1)];
    const candidates = adjacent?.querySelectorAll<HTMLElement>('[data-issue],[data-empty]');
    if (candidates) next = candidates[Math.min(index, candidates.length - 1)];
  } else return;
  event.preventDefault();
  next?.focus();
}
