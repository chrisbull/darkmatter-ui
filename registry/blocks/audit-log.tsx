'use client';
import { useEffect, useState, useRef, type ReactNode } from 'react';
import { Button, DateRangePicker, type DateRange, type DateRangePickerProps } from '@darkmatter-ui/react';
import { DataTable, type Column } from './data-table';
import { Filter, scopeKey, Unavailable, type Scope } from './admin-ui';
export type AuditEvent = {
  id: string;
  actor: string;
  type: string;
  target: string;
  timestamp: string;
  redacted: readonly { label: string; before: string; after: string }[];
};
export type AuditLogProps = Scope & {
  events: readonly AuditEvent[];
  emptyAction?: ReactNode;
  presets?: DateRangePickerProps['presets'];
};
export function AuditLog(p: AuditLogProps) {
  return p.state ? <Unavailable key={scopeKey(p)} {...p} /> : <Log key={scopeKey(p)} {...p} />;
}
function localDay(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}
function Log(p: AuditLogProps) {
  const root = useRef<HTMLDivElement>(null);
  const [actor, setActor] = useState(''),
    [type, setType] = useState(''),
    [range, setRange] = useState<DateRange | null>(null),
    [open, setOpen] = useState<string>(),
    [local, setLocal] = useState(false);
  useEffect(() => setLocal(true), []);
  const options = (field: 'actor' | 'type') =>
    Array.from(new Set(p.events.map((e) => e[field])), (id) => ({ id, label: id }));
  const rows = p.events.filter((r) => {
    const day = localDay(new Date(r.timestamp));
    return (
      (!actor || r.actor === actor) &&
      (!type || r.type === type) &&
      (!range || (day >= range.start && day <= range.end))
    );
  });
  const columns: Column<AuditEvent>[] = [
    { id: 'actor', label: 'Actor', value: (r) => r.actor },
    { id: 'type', label: 'Event', value: (r) => r.type },
    { id: 'target', label: 'Target', value: (r) => r.target },
    {
      id: 'timestamp',
      width: 260,
      label: 'Time',
      value: (r) => Date.parse(r.timestamp),
      render: (r) => (
        <time dateTime={r.timestamp}>
          {local
            ? new Date(r.timestamp).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'long' })
            : r.timestamp}
        </time>
      ),
    },
    {
      id: 'details',
      label: 'Changes',
      sortable: false,
      value: () => '',
      render: (r) => (
        <Button
          variant="ghost"
          aria-label={`${open === r.id ? 'Hide details' : 'Details'} for ${r.target}`}
          aria-expanded={open === r.id}
          onClick={() => setOpen(open === r.id ? undefined : r.id)}
        >
          {open === r.id ? 'Hide' : 'Details'}
        </Button>
      ),
    },
  ];
  return (
    <div ref={root} className="dm-ui dmx-admin">
      <div className="dmx-admin-filters">
        <Filter label="actor" options={options('actor')} value={actor} set={setActor} />
        <Filter label="event type" options={options('type')} value={type} set={setType} />
        <DateRangePicker label="Event dates" value={range} onChange={setRange} presets={p.presets} />
      </div>
      <DataTable
        label="Audit events"
        emptyAction={p.emptyAction}
        rows={rows}
        workspaceKey={p.workspaceKey}
        columns={columns}
        getRowId={(r) => r.id}
        resetExternalFilters={
          actor || type || range
            ? () => {
                setActor('');
                setType('');
                setRange(null);
              }
            : undefined
        }
        renderDetail={(r) =>
          r.id === open && (
            <div>
              {r.redacted.length
                ? r.redacted.map((field, i) => (
                    <div key={i}>
                      <strong>{field.label}</strong> · Before: <span>{field.before}</span> · After:{' '}
                      <span>{field.after}</span>
                    </div>
                  ))
                : 'No visible changes'}
              <Button
                variant="ghost"
                aria-label={`Close changes for ${r.target}`}
                onClick={() => {
                  setOpen(undefined);
                  root.current?.querySelector<HTMLElement>('.dmx-resource')?.focus();
                }}
              >
                Close changes
              </Button>
            </div>
          )
        }
      />
    </div>
  );
}
