'use client';
import {
  useLayoutEffect,
  useState,
  useRef,
  useId,
  useEffect,
  type ComponentProps,
  type ReactNode,
} from 'react';
import { Button, Input } from './controls.js';
import { ColorSwatchPicker, type ColorSwatchPickerProps } from './record-controls.js';
import { part } from './parts.js';
import { useValue } from './state.js';
import type { Choice } from './forms.js';

type Base = Omit<ComponentProps<'div'>, 'onChange' | 'defaultValue'> & { label: string; disabled?: boolean };
type Options = Base & { options: readonly Choice[] };
export type ComboboxProps = Options & {
  value?: string;
  defaultValue?: string;
  onChange?: (id: string) => void;
};
export type MultiSelectProps = Options & {
  value?: readonly string[];
  defaultValue?: readonly string[];
  onChange?: (ids: readonly string[]) => void;
  onCreate?: (text: string) => Promise<Choice>;
};
export function Combobox({ value, defaultValue = '', onChange, ...props }: ComboboxProps) {
  const [id, set] = useValue(value, defaultValue, onChange);
  return <Search {...props} ids={id ? [id] : []} change={(ids) => set(ids[0] ?? '')} />;
}
export function MultiSelect({ value, defaultValue = [], onChange, ...props }: MultiSelectProps) {
  const [ids, set] = useValue(value, defaultValue, onChange);
  return <Search {...props} multiple ids={[...new Set(ids)]} change={set} />;
}
function matches(item: Choice, query: string) {
  return item.label.toLowerCase().includes(query.trim().toLowerCase());
}
function Search({
  label,
  options,
  disabled,
  ids,
  change,
  multiple,
  onCreate,
  className,
  ...props
}: Options & {
  ids: readonly string[];
  change: (ids: readonly string[]) => void;
  multiple?: boolean;
  onCreate?: MultiSelectProps['onCreate'];
}) {
  const [created, remember] = useState<Choice[]>([]);
  const [query, filter] = useState('');
  const [expanded, show] = useState(false);
  // Keep explicit Create navigation distinct from a numeric result index:
  // shrinking options must never turn a previously active choice into Create.
  const [position, highlight] = useState<number | 'create'>(0);
  const [error, fail] = useState(false);
  const [busy, pending] = useState(false);
  const lock = useRef<symbol | null>(null);
  const latest = useRef({ ids, change });
  useLayoutEffect(() => {
    latest.current = { ids, change };
  });
  useLayoutEffect(() => {
    if (disabled || !onCreate) pending(false);
    return () => {
      lock.current = null;
    };
  }, [disabled, !!onCreate]);
  const input = useRef<HTMLInputElement>(null);
  const list = useId();
  const all = [...options, ...created.filter((c) => !options.some((o) => o.id === c.id))];
  const text = (id: string) => all.find((o) => o.id === id)?.label ?? id;
  const results = all.filter((o) => matches(o, query) && (!multiple || !ids.includes(o.id)));
  const create =
    !!onCreate && !!query.trim() && !all.some((o) => o.label.toLowerCase() === query.trim().toLowerCase());
  const available = results.filter((item) => !item.disabled);
  const count = available.length + Number(create);
  const resultText = count === 0 ? 'No matches' : count === 1 ? '1 result' : `${count} results`;
  const index =
    position === 'create' && create
      ? available.length
      : typeof position === 'number' && position < available.length
        ? position
        : available.length
          ? 0
          : -1;
  const current = available[index];
  const open = expanded && !disabled;
  const active = open && index >= 0 ? `${list}-${index}` : undefined;
  useEffect(() => {
    if (active) document.getElementById(active)?.scrollIntoView({ block: 'nearest' });
  }, [active]);
  function reset() {
    filter('');
    highlight(0);
    fail(false);
  }
  function remove(id: string) {
    change(ids.filter((i) => i !== id));
    input.current?.focus();
  }
  async function select(item?: Choice) {
    if (lock.current || disabled || item?.disabled) return;
    if (!item && create && onCreate) {
      const request = Symbol();
      lock.current = request;
      pending(true);
      try {
        item = await onCreate(query.trim());
        if (lock.current !== request || item.disabled) return;
        const added = item;
        remember((prev) => (prev.some((o) => o.id === added.id) ? prev : [...prev, added]));
      } catch {
        if (lock.current === request) fail(true);
        return;
      } finally {
        if (lock.current === request) {
          pending(false);
          lock.current = null;
        }
      }
    }
    if (!item) return;
    const { ids: selected, change: emit } = latest.current;
    if (!selected.includes(item.id)) emit(multiple ? [...selected, item.id] : [item.id]);
    reset();
    if (!multiple) show(false);
  }
  return (
    <div
      {...props}
      className={part('search', className)}
      onBlur={(e) => {
        props.onBlur?.(e);
        if (!e.currentTarget.contains(e.relatedTarget)) {
          show(false);
          if (!lock.current) reset();
        }
      }}
    >
      <div className="dm-cluster">
        {multiple &&
          ids.map((id) => (
            <Button
              key={id}
              disabled={disabled || busy}
              aria-label={`Remove ${text(id)}`}
              onClick={() => remove(id)}
            >
              {text(id)} ×
            </Button>
          ))}
        <Input
          ref={input}
          role="combobox"
          aria-label={label}
          data-dm-escape={open ? 'picker' : undefined}
          aria-expanded={open}
          aria-controls={open ? list : undefined}
          aria-activedescendant={active}
          aria-autocomplete="list"
          aria-invalid={error}
          autoComplete="off"
          placeholder={label}
          disabled={disabled}
          readOnly={busy}
          value={open || multiple ? query : ids.length ? text(ids[0]) : ''}
          onClick={() => show(true)}
          onChange={(e) => {
            const text = e.target.value;
            filter(text);
            const hasResult = all.some(
              (item) => !item.disabled && (!multiple || !ids.includes(item.id)) && matches(item, text),
            );
            highlight(!hasResult && onCreate && text.trim() ? 'create' : 0);
            show(true);
            fail(false);
          }}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing || e.keyCode === 229 || busy) return;
            if (e.key === 'Escape' && open) {
              e.preventDefault();
              e.stopPropagation();
              reset();
              show(false);
            }
            if (e.key === 'Backspace' && multiple && !query && ids.length) {
              e.preventDefault();
              remove(ids[ids.length - 1]);
            }
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault();
              show(true);
              if (count) {
                const next =
                  !open || index < 0
                    ? e.key === 'ArrowDown'
                      ? 0
                      : count - 1
                    : (index + (e.key === 'ArrowDown' ? 1 : -1) + count) % count;
                highlight(next === available.length ? 'create' : next);
              }
            }
            if (e.key === 'Enter' && open) {
              e.preventDefault();
              if (active) void select(current);
            }
          }}
        />
        {!multiple && ids.length > 0 && (
          <Button
            aria-label={`Clear ${label}`}
            disabled={disabled}
            onClick={() => {
              remove(ids[0]);
              reset();
              show(false);
            }}
          >
            Clear
          </Button>
        )}
      </div>
      <div role="status" className="dm-hint">
        {multiple && `${ids.length} selected`}
        {open && multiple && ' · '}
        {open && <span>{busy ? 'Creating…' : resultText}</span>}
      </div>
      {error && (
        <div role="alert" className="dm-error">
          Creation failed
        </div>
      )}
      {open && (
        <div id={list} role="listbox" aria-label={label} className="dm-options">
          {results.map((item) => {
            const pos = available.indexOf(item);
            return (
              <div
                role="option"
                key={item.id}
                id={pos < 0 ? undefined : `${list}-${pos}`}
                aria-disabled={item.disabled || busy}
                aria-selected={ids.includes(item.id)}
                data-highlighted={current === item || undefined}
                className="dm-menu-item"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => void select(item)}
              >
                {item.label}
              </div>
            );
          })}
          {create && (
            <div
              role="option"
              id={`${list}-${available.length}`}
              aria-selected={false}
              data-highlighted={index === available.length || undefined}
              className="dm-menu-item"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => void select()}
            >
              Create “{query.trim()}”
            </div>
          )}
        </div>
      )}
    </div>
  );
}
export type IconChoice = Choice & { group: string; icon: ReactNode };
export type IconPickerProps = Base & {
  icons: readonly IconChoice[];
  value?: string;
  defaultValue?: string;
  onChange?: (id: string) => void;
  swatches?: ColorSwatchPickerProps;
};
export function IconPicker({
  label,
  icons,
  value,
  defaultValue = '',
  onChange,
  swatches,
  disabled,
  className,
  ...props
}: IconPickerProps) {
  const [selected, set] = useValue(value, defaultValue, onChange);
  const [query, filter] = useState('');
  const search = useRef<HTMLInputElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const visible = icons.filter((i) => matches(i, query));
  const groups = [...new Set(visible.map((i) => i.group))];
  const buttons = () => Array.from(grid.current!.querySelectorAll<HTMLButtonElement>('button:enabled'));
  return (
    <div {...props} className={part('field', className)}>
      <Input
        ref={search}
        aria-label={`Find ${label}`}
        placeholder={`Find ${label}`}
        type="search"
        disabled={disabled}
        value={query}
        onChange={(e) => filter(e.target.value)}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing || e.keyCode === 229) return;
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            buttons()[0]?.focus();
          }
        }}
      />
      <div
        ref={grid}
        onKeyDown={(e) => {
          const items = buttons();
          const i = items.indexOf(e.target as HTMLButtonElement);
          const delta = (
            {
              ArrowRight: 1,
              ArrowLeft: -1,
              ArrowDown: 4,
              ArrowUp: -4,
              Home: -i,
              End: items.length - 1 - i,
            } as Record<string, number>
          )[e.key];
          if (delta !== undefined) {
            e.preventDefault();
            if (i + delta < 0) search.current?.focus();
            else items[Math.min(items.length - 1, i + delta)]?.focus();
          }
        }}
      >
        {groups.map((group) => (
          <div role="group" aria-label={group} key={group}>
            <span className="dm-hint">{group}</span>
            <div className="dm-icons">
              {visible
                .filter((i) => i.group === group)
                .map((i) => (
                  <Button
                    key={i.id}
                    title={i.label}
                    aria-label={i.label}
                    aria-pressed={selected === i.id}
                    disabled={disabled || i.disabled}
                    onClick={() => set(i.id)}
                  >
                    {i.icon}
                  </Button>
                ))}
            </div>
          </div>
        ))}
        {!visible.length && <span role="status">No matches</span>}
      </div>
      <Button
        disabled={disabled || !selected}
        onClick={() => {
          filter('');
          set('');
          search.current?.focus();
        }}
      >
        Clear {label}
      </Button>
      {swatches && <ColorSwatchPicker {...swatches} disabled={disabled || swatches.disabled} />}
    </div>
  );
}
