'use client';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import {
  AppHeader, Button,
  Checkbox,
  FilterChip,
  IconButton,
  Input,
  Select,
  Popover,
  type FilterCondition,
  type FilterGroup,
  type ViewController,
} from '@darkmatter-ui/react';
import { ArrowLeft, ArrowRight, Bookmark, ListFilter, SlidersHorizontal, X } from 'lucide-react';
import './blocks.css';

type Option = { id: string; label: string };
export type ViewField = Option & { sortable?: boolean };
export { localRows, type FieldValue } from './view-query';
export type ViewToolbarProps = {
  controller: ViewController;
  label: string;
  fields: readonly ViewField[];
  properties?: readonly Option[];
  grouping?: readonly Option[];
  quick?: readonly { label: string; condition: FilterCondition }[];
  leading?: ReactNode;
  trailing?: ReactNode;
};

type Rule = FilterCondition | FilterGroup;
function replace(group: FilterGroup, path: number[], next?: Rule): FilterGroup {
  const [index, ...rest] = path;
  const rules = group.rules.slice();
  const current = rules[index];
  if (rest.length && 'rules' in current) {
    const child = replace(current, rest, next);
    next = child.rules.length ? child : undefined;
  }
  if (next) rules[index] = next;
  else rules.splice(index, 1);
  return { ...group, rules };
}
function conditions(group: FilterGroup, path: number[] = []): { rule: FilterCondition; path: number[] }[] {
  return group.rules.flatMap((rule, index) => {
    const child = [...path, index];
    return 'rules' in rule ? conditions(rule, child) : [{ rule, path: child }];
  });
}
function Builder({
  group,
  fields,
  change,
  path = [],
}: {
  group: FilterGroup;
  fields: readonly ViewField[];
  change: (group: FilterGroup) => void;
  path?: number[];
}) {
  const blank: FilterCondition = { field: fields[0].id, operator: 'is', value: '' };
  const add = (rule: Rule) => change({ ...group, rules: [...group.rules, rule] });
  return (
    <div className="dmx-builder">
      <div className="dmx-line">
        <Select
          aria-label="Match"
          value={group.match}
          onChange={(e) => change({ ...group, match: e.target.value as FilterGroup['match'] })}
        >
          <option value="and">Match all (AND)</option>
          <option value="or">Match any (OR)</option>
        </Select>
        <Button variant="ghost" onClick={() => add(blank)}>
          Add condition
        </Button>
        <Button variant="ghost" onClick={() => add({ match: 'or', rules: [blank] })}>
          Add group
        </Button>
      </div>
      {group.rules.map((rule, i) => {
        const update = (next?: Rule) => change(replace(group, [i], next));
        const nested = 'rules' in rule;
        const remove = (
          <IconButton label={nested ? 'Remove group' : 'Remove condition'} onClick={() => update()}>
            <X size={13} />
          </IconButton>
        );
        return (
          <div className="dmx-rule" key={i}>
            {nested ? (
              <Builder
                group={rule}
                fields={fields}
                path={[...path, i]}
                change={(child) => update(child.rules.length ? child : undefined)}
              />
            ) : (
              <>
                <Select
                  aria-label="Field"
                  value={rule.field}
                  onChange={(e) => update({ ...rule, field: e.target.value })}
                >
                  {fields.map((field) => (
                    <option key={field.id} value={field.id}>
                      {field.label}
                    </option>
                  ))}
                </Select>
                <Select
                  aria-label="Operator"
                  value={rule.operator}
                  onChange={(e) =>
                    update({ ...rule, operator: e.target.value as FilterCondition['operator'] })
                  }
                >
                  {['is', 'is not', 'contains'].map((op) => (
                    <option key={op}>{op}</option>
                  ))}
                </Select>
                <div className="dmx-rule-value">
                  <Input
                    aria-label="Value"
                    data-path={[...path, i].join('-')}
                    value={rule.value}
                    onChange={(e) => update({ ...rule, value: e.target.value })}
                  />
                  {remove}
                </div>
              </>
            )}
            {nested && remove}
          </div>
        );
      })}
    </div>
  );
}

function Display({ controller, fields, properties = [], grouping }: ViewToolbarProps) {
  const { value, change, resetDisplay } = controller;
  const { sort, visible, order } = value;
  const ordered = order ? order.flatMap((id) => properties.filter((p) => p.id === id)) : properties;
  function move(index: number, delta: number) {
    const ids = ordered.map((p) => p.id);
    ids.splice(index + delta, 0, ...ids.splice(index, 1));
    change({ ...value, order: ids });
  }
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <Button aria-label="Display" variant="ghost">
          <SlidersHorizontal size={14} />
          <span>Display</span>
        </Button>
      </Popover.Trigger>
      <Popover.Content align="end" className="dmx-options" aria-label="Visible properties">
        {grouping && value.layout === 'list' && (
          <label>
            Group by
            <Select value={value.group} onChange={(e) => change({ ...value, group: e.target.value })}>
              <option value="">None</option>
              {grouping.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </Select>
          </label>
        )}
        <label>
          Sort by
          <Select
            value={sort?.field ?? ''}
            onChange={(e) =>
              change({
                ...value,
                sort: e.target.value ? { field: e.target.value, direction: 'asc' } : undefined,
              })
            }
          >
            <option value="">Default</option>
            {fields
              .filter((f) => f.sortable !== false)
              .map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
          </Select>
        </label>
        {sort && (
          <label>
            Direction
            <Select
              value={sort.direction}
              onChange={(e) =>
                change({ ...value, sort: { ...sort, direction: e.target.value === 'desc' ? 'desc' : 'asc' } })
              }
            >
              <option value="asc">Ascending</option>
              <option value="desc">Descending</option>
            </Select>
          </label>
        )}
        {ordered.map(({ id, label }, i) => (
          <div className="dmx-line" key={id}>
            <label className="dmx-choice">
              <Checkbox
                checked={visible.includes(id)}
                disabled={value.layout === 'table' && visible.length === 1 && visible.includes(id)}
                onCheckedChange={(on) =>
                  change({ ...value, visible: on ? [...visible, id] : visible.filter((k) => k !== id) })
                }
              />
              Show {label}
            </label>
            {value.layout === 'table' && (
              <>
                <IconButton label={`Move ${label} left`} disabled={!i} onClick={() => move(i, -1)}>
                  <ArrowLeft size={14} />
                </IconButton>
                <IconButton
                  label={`Move ${label} right`}
                  disabled={i === ordered.length - 1}
                  onClick={() => move(i, 1)}
                >
                  <ArrowRight size={14} />
                </IconButton>
              </>
            )}
          </div>
        ))}
        <Button onClick={resetDisplay}>Reset display</Button>
      </Popover.Content>
    </Popover.Root>
  );
}

function Views({ controller }: { controller: ViewController }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [scope, setScope] = useState(controller.scope);
  return (
    <Popover.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setName(controller.name);
        setScope(controller.canShare ? controller.scope : 'personal');
      }}
    >
      <Popover.Trigger asChild>
        <Button aria-label="Saved views" variant="ghost">
          <Bookmark size={14} />
          <span>Views</span>
        </Button>
      </Popover.Trigger>
      <Popover.Content className="dmx-options" align="end" aria-label="Saved views">
        {controller.views.map((saved) => (
          <Button
            key={`${saved.scope}:${saved.name}`}
            variant="ghost"
            onClick={() => {
              controller.open(saved);
              setOpen(false);
            }}
          >
            {saved.name}
            {saved.scope === 'workspace' && ' · Workspace'}
          </Button>
        ))}
        <label>
          View name
          <Input value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label>
          View scope
          <Select
            value={scope}
            onChange={(e) => setScope(e.target.value === 'workspace' ? 'workspace' : 'personal')}
          >
            <option value="personal">Personal</option>
            {controller.canShare && <option value="workspace">Workspace</option>}
          </Select>
        </label>
        <div className="dmx-line">
          <Button
            onClick={() => {
              controller.cancel();
              setOpen(false);
            }}
          >
            Cancel changes
          </Button>
          <Button
            variant="primary"
            disabled={!name.trim()}
            onClick={() => {
              controller.save(name, scope);
              setOpen(false);
            }}
          >
            Save view
          </Button>
        </div>
      </Popover.Content>
    </Popover.Root>
  );
}

export function ViewToolbar(props: ViewToolbarProps) {
  const { controller, label, fields, quick, leading, trailing } = props;
  const { value, change, clear } = controller;
  const { search, filters } = value;
  const setFilters = (next: FilterGroup) => change({ ...value, filters: next });
  const [open, setOpen] = useState(false);
  const target = useRef('');
  const filter = useRef<HTMLButtonElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const adjacent = useRef<number | undefined>(undefined);
  const entries = conditions(filters);
  const active = !!search || !!entries.length;
  useLayoutEffect(() => {
    if (adjacent.current === undefined) return;
    const chips = strip.current?.querySelectorAll<HTMLButtonElement>('.dm-filter-chip > button:first-child');
    (chips?.[Math.min(adjacent.current, chips.length - 1)] ?? filter.current)?.focus();
    adjacent.current = undefined;
  });
  function edit(path: string) {
    target.current = path;
    setOpen(true);
  }
  return (
    <>
      <AppHeader className="dmx-header">
        {leading}
        <Popover.Root open={open} onOpenChange={setOpen}>
          <Popover.Trigger asChild>
            <Button ref={filter} aria-label="Filter" variant="ghost">
              <ListFilter size={15} />
              <span>Filter</span>
            </Button>
          </Popover.Trigger>
          <Popover.Content
            className="dmx-builder-panel"
            align="end"
            aria-label="Filter records"
            onOpenAutoFocus={(e) => {
              if (!target.current) return;
              const field = (e.target as HTMLElement).querySelector<HTMLInputElement>(
                `[data-path="${target.current}"]`,
              );
              if (field) {
                e.preventDefault();
                field.focus();
              }
              target.current = '';
            }}
          >
            <label>
              Filter {label}
              <Input
                value={search}
                onChange={(e) => change({ ...value, search: e.target.value })}
                placeholder="Search records"
              />
            </label>
            {quick && (
              <div className="dmx-line">
                {quick.map((item) => (
                  <Button
                    key={item.label}
                    onClick={() => setFilters({ ...filters, rules: [...filters.rules, item.condition] })}
                  >
                    {item.label}
                  </Button>
                ))}
              </div>
            )}
            {!!fields.length && <Builder fields={fields} group={filters} change={setFilters} />}
          </Popover.Content>
        </Popover.Root>
        <Display {...props} />
        <Views controller={controller} />
        {trailing}
      </AppHeader>
      {active && (
        <div className="dmx-filter dm-ui" ref={strip}>
          {search && (
            <FilterChip
              field="Search"
              operator="contains"
              value={search}
              onEdit={() => edit('')}
              onRemove={() => {
                adjacent.current = 0;
                change({ ...value, search: '' });
              }}
            />
          )}
          {entries.map(({ rule, path }, index) => (
            <FilterChip
              key={path.join('-')}
              {...rule}
              field={fields.find((field) => field.id === rule.field)?.label ?? rule.field}
              onEdit={() => edit(path.join('-'))}
              onRemove={() => {
                adjacent.current = index + Number(!!search);
                setFilters(replace(filters, path));
              }}
            />
          ))}
          <Button
            variant="ghost"
            onClick={() => {
              clear();
              filter.current?.focus();
            }}
          >
            Clear filters
          </Button>
        </div>
      )}
    </>
  );
}
