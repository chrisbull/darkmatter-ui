'use client';

import { useCallback, useRef, useState, type ReactElement, type ReactNode } from 'react';
import {
  useBulkActions,
  type ActionResult,
  type ActivityEvent,
  Button,
  DropdownMenu as Menu,
  IconButton,
  Input,
} from '@darkmatter-ui/react';
import {
  Check,
  ChevronDown,
  Circle,
  CircleCheck,
  CircleDashed,
  CircleDot,
  CircleFadingArrowUp,
  Plus,
} from 'lucide-react';
import './blocks.css';

export const relationships = { related: 'Related to', 'blocked-by': 'Blocked by', duplicate: 'Duplicate of' };
export type RecordLink = { type: keyof typeof relationships; id: string };
export type RecordLabel = { name: string; color: string; scope: 'personal' | 'workspace' };
export type Draft = {
  title: string;
  statusId: string;
  parentId?: string;
  description?: string;
  priority?: string;
  labels?: readonly string[];
  labelDetails?: readonly RecordLabel[];
  assignee?: string;
  project?: string;
  milestone?: string;
  attachments?: readonly File[];
  links?: readonly RecordLink[];
};
export type Issue = Draft & { id: string; activity?: readonly ActivityEvent[] };
export type Status = {
  id: string;
  label: string;
  tone: 'neutral' | 'accent' | 'success' | 'warning' | 'danger';
  symbol?: 'dashed' | 'half' | 'check' | 'dot';
  complete?: boolean;
};
export type RecordOptions = {
  assignee?: readonly string[];
  priority?: readonly string[];
  project?: readonly string[];
  milestone?: readonly string[];
  labels?: readonly string[];
  allowWorkspaceLabels?: boolean;
};
type StatusChange = (ids: string[], statusId: string) => ActionResult | Promise<ActionResult>;
export type IssueActions = {
  statuses: readonly Status[];
  options?: RecordOptions;
  busy?: boolean;
  statusScope?: string;
  /** The workspace already owns the request, busy state and retry UI. */
  statusManaged?: boolean;
  // Keep void callbacks compatible, including handlers that implicitly return a host value.
  onStatus?: StatusChange | ((...args: Parameters<StatusChange>) => void);
  onCreate?: (draft: Draft) => void | Promise<void>;
  onEdit?: (id: string, draft: Draft) => void | Promise<void>;
};
// One dispatcher per standalone view, not per picker. A selected row's
// overflow action is bulk even if the selection only contains one ID.
export function useRecordStatus(
  actions: IssueActions,
  eligible: string[],
  selection?: {
    selected: readonly string[];
    onSelection: (ids: string[]) => void;
    onSelectionStatus?: IssueActions['onStatus'];
  },
) {
  const { statuses, onStatus, statusManaged, statusScope, busy } = actions;
  const bulk = selection?.onSelectionStatus ?? onStatus;
  const moves =
    !statusManaged && onStatus
      ? statuses.flatMap((status) => [
          {
            id: `row:${status.id}`,
            label: status.label,
            placement: 'row' as const,
            run: (ids: string[]) => onStatus(ids, status.id),
          },
          {
            id: `bulk:${status.id}`,
            label: status.label,
            placement: 'bulk' as const,
            run: (ids: string[]) => bulk?.(ids, status.id),
          },
        ])
      : [];
  const dispatch = useBulkActions(
    JSON.stringify([statusScope, selection ? 'view' : eligible]),
    eligible,
    selection?.selected ?? [],
    selection?.onSelection ?? (() => {}),
    moves,
  );
  const retry = dispatch.retry;
  return {
    busy: busy || dispatch.busy,
    onStatus:
      statusManaged || !onStatus
        ? onStatus
        : (ids: string[], id: string) => dispatch.run(`row:${id}`, ids, 'row'),
    onSelectionStatus:
      statusManaged || !onStatus ? bulk : (ids: string[], id: string) => dispatch.run(`bulk:${id}`, ids),
    feedback: retry && (
      <div className="dmx-line dm-ui" role="alert">
        Status change failed for {retry.ids.join(', ')}.
        <Button disabled={busy} onClick={retry.run}>
          Retry {retry.count} failed
        </Button>
      </div>
    ),
  };
}

// A retired or unknown status is displayable, never a creation target.
export function creationStatus(statuses: readonly Status[], preferred?: string) {
  return (
    statuses.find((status) => status.id && status.id === preferred)?.id ??
    statuses.find((status) => status.id)?.id
  );
}
export const unmapped: Status = { id: '', label: 'Unmapped', tone: 'danger' };
export function Glyph({ status }: { status: Status }) {
  const Icon = status.symbol
    ? { dashed: CircleDashed, half: CircleFadingArrowUp, check: CircleCheck, dot: CircleDot }[status.symbol]
    : Circle;
  return (
    <Icon size={15} strokeWidth={2.3} className="dmx-glyph" data-tone={status.tone} aria-hidden="true" />
  );
}

type Choice = { id: string; label: string; icon?: ReactNode; shortcut?: string };
type PickerProps = {
  children: ReactElement;
  choices: readonly Choice[];
  selected: readonly string[];
  onSelect: (id: string) => void;
  afterSelect?: () => void;
  search?: string;
  multiple?: boolean;
  disabled?: boolean;
  onCreateLabel?: () => void;
};
// Row status, selection actions and draft fields share the same keyboard menu.
export function PropertyPicker({
  children,
  choices,
  selected,
  onSelect,
  afterSelect,
  search,
  multiple,
  disabled,
  onCreateLabel,
}: PickerProps) {
  const [query, setQuery] = useState('');
  // Radix puts keyboard focus on its first menu item. A searchable menu
  // starts in its input, then ArrowDown hands navigation back to Radix.
  const focusSearch = useCallback((input: HTMLInputElement | null) => {
    if (!input) return;
    const frame = requestAnimationFrame(() => input.focus());
    return () => cancelAnimationFrame(frame);
  }, []);
  const moved = useRef(false);
  const nesting = useRef(false);
  const visible = choices.filter((choice) => choice.label.toLowerCase().includes(query.toLowerCase()));
  return (
    <Menu.Root
      onOpenChange={(open) => {
        if (!open) setQuery('');
      }}
    >
      <Menu.Trigger asChild>{children}</Menu.Trigger>
      <Menu.Content
        align="start"
        onCloseAutoFocus={(event) => {
          if (nesting.current || (moved.current && afterSelect)) event.preventDefault();
          if (moved.current) afterSelect?.();
          nesting.current = false;
          moved.current = false;
        }}
      >
        {search && (
          <Input
            ref={focusSearch}
            aria-label={search}
            placeholder={search}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown' || event.key === 'Enter') {
                event.preventDefault();
                event.currentTarget.parentElement?.querySelector<HTMLElement>('[role=menuitem]')?.focus();
              }
              if (event.key !== 'Escape' && event.key !== 'Tab') event.stopPropagation();
            }}
          />
        )}
        {!visible.length && <Menu.Label>No matches</Menu.Label>}
        {visible.map(({ id, label, icon, shortcut }) => (
          <Menu.Item
            key={id}
            disabled={disabled}
            onSelect={(event) => {
              if (multiple) event.preventDefault();
              moved.current = true;
              onSelect(id);
            }}
          >
            {icon}
            {label}
            {shortcut && <small>{shortcut}</small>}
            {selected.includes(id) && <Check size={14} aria-label="Selected" />}
          </Menu.Item>
        ))}
        {onCreateLabel && (
          <>
            <Menu.Separator />
            <Menu.Item
              onSelect={() => {
                nesting.current = true;
                onCreateLabel();
              }}
            >
              <Plus size={14} />
              Create label
            </Menu.Item>
          </>
        )}
      </Menu.Content>
    </Menu.Root>
  );
}
export function StatusPicker({
  ids,
  statuses,
  onStatus,
  statusId,
  compact = false,
  busy,
  afterMove,
  composer = false,
}: IssueActions & {
  ids: string[];
  statusId?: string;
  compact?: boolean;
  afterMove?: () => void;
  composer?: boolean;
}) {
  const status = statuses.find((s) => s.id === statusId) ?? unmapped;
  const label =
    statusId === undefined
      ? 'Change status'
      : `${composer ? 'Status' : `Status for ${ids[0]}`}: ${status.label}`;
  if (!onStatus || !statuses.length)
    return (
      <span
        className="dmx-line"
        role={compact ? 'img' : undefined}
        aria-label={compact ? label : undefined}
        title={label}
      >
        <Glyph status={status} />
        {!compact && status.label}
      </span>
    );
  return (
    <PropertyPicker
      choices={statuses.map((s) => ({ ...s, icon: <Glyph status={s} /> }))}
      selected={statusId === undefined ? [] : [statusId]}
      disabled={busy}
      afterSelect={afterMove}
      onSelect={(id) => onStatus(ids, id)}
    >
      {compact ? (
        <IconButton label={label} disabled={busy}>
          <Glyph status={status} />
        </IconButton>
      ) : (
        <Button aria-label={label} disabled={busy}>
          {statusId !== undefined && <Glyph status={status} />}
          {statusId !== undefined ? status.label : label}
          <ChevronDown size={13} />
        </Button>
      )}
    </PropertyPicker>
  );
}
