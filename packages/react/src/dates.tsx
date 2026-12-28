'use client';
import { useState, useEffect, useRef, type ComponentProps } from 'react';
import { Button } from './controls.js';
import * as Popover from './popover.js';
import { useValue } from './state.js';
import { part } from './parts.js';

/** Local calendar days, YYYY-MM-DD. No timestamps cross the component boundary. */
export type DateRange = { start: string; end: string };
type Dates = {
  label: string;
  locale?: string;
  disabled?: boolean;
  isDisabled?: (day: string) => boolean;
  initialDay?: string;
};
function parse(day: string) {
  return new Date(`${day}T12:00:00`);
}
function key(d: Date) {
  return [
    String(d.getFullYear()).padStart(4, '0'),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-');
}
function valid(d: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(d) && key(parse(d)) === d;
}
function shift(day: string, n: number) {
  const d = parse(day);
  d.setDate(d.getDate() + n);
  return key(d);
}
function format(day: string, locale: string) {
  return valid(day)
    ? parse(day).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' })
    : day;
}
function monthStart(day: string, n = 0) {
  const d = parse(day);
  d.setMonth(d.getMonth() + n, 1);
  return key(d);
}
export type CalendarProps = Dates &
  Omit<ComponentProps<'div'>, 'defaultValue' | 'onChange'> & {
    value?: string;
    defaultValue?: string;
    onChange?: (day: string) => void;
    range?: DateRange;
  };
export function Calendar({
  label,
  initialDay,
  locale = 'en-US',
  value,
  defaultValue = '',
  onChange,
  range,
  isDisabled,
  disabled,
  className,
  ...props
}: CalendarProps) {
  const [selected, set] = useValue(value, defaultValue, onChange);
  const [cursor, move] = useState(selected || initialDay || '');
  const root = useRef<HTMLDivElement>(null);
  const focus = useRef(false);
  useEffect(() => {
    if (!cursor) move(key(new Date()));
  }, [cursor]);
  useEffect(() => {
    if (selected && valid(selected)) move(selected);
  }, [selected]);
  useEffect(() => {
    if (focus.current) {
      focus.current = false;
      root.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus();
    }
  }, [cursor]);
  if (!valid(cursor))
    return (
      <div {...props} className={part('calendar', className)}>
        {cursor && <span role="alert">Invalid date</span>}
      </div>
    );
  const first = monthStart(cursor),
    last = shift(monthStart(cursor, 1), -1);
  const days = Array.from({ length: parse(last).getDate() }, (_, i) => shift(first, i));
  const active = isDisabled?.(cursor) ? days.find((day) => !isDisabled(day)) : cursor;
  function navigate(day: string, n: number) {
    let next = shift(day, n);
    for (let i = 0; i < 366; i++) {
      if (!isDisabled?.(next)) {
        focus.current = true;
        move(next);
        return;
      }
      next = shift(next, Math.sign(n) || 1);
    }
  }
  return (
    <div {...props} className={part('calendar', className)} role="group" aria-label={label}>
      <div className="dm-cluster">
        <Button aria-label="Previous month" disabled={disabled} onClick={() => move(monthStart(first, -1))}>
          ‹
        </Button>
        <strong aria-live="polite">
          {parse(first).toLocaleDateString(locale, { month: 'long', year: 'numeric' })}
        </strong>
        <Button aria-label="Next month" disabled={disabled} onClick={() => move(monthStart(first, 1))}>
          ›
        </Button>
      </div>
      <div className="dm-days" ref={root}>
        {Array.from({ length: 7 }, (_, i) => (
          <span key={i} aria-hidden="true">
            {parse(shift('2026-03-01', i)).toLocaleDateString(locale, { weekday: 'short' })}
          </span>
        ))}
        {days.map((day, i) => (
          <Button
            key={day}
            variant="ghost"
            style={i === 0 ? { gridColumnStart: parse(first).getDay() + 1 } : undefined}
            aria-label={`${i + 1} · ${day}`}
            disabled={disabled || isDisabled?.(day)}
            tabIndex={day === active ? 0 : -1}
            aria-pressed={range ? day >= range.start && day <= range.end : day === selected}
            onClick={() => {
              move(day);
              set(day);
            }}
            onKeyDown={(e) => {
              const offsets: Record<string, number> = {
                ArrowLeft: -1,
                ArrowRight: 1,
                ArrowDown: 7,
                ArrowUp: -7,
                Home: -parse(day).getDay(),
                End: 6 - parse(day).getDay(),
              };
              if (Object.hasOwn(offsets, e.key)) {
                e.preventDefault();
                navigate(day, offsets[e.key]);
              }
            }}
          >
            {i + 1}
          </Button>
        ))}
      </div>
    </div>
  );
}
type Trigger = Dates & Omit<ComponentProps<'button'>, 'value' | 'onChange' | 'defaultValue' | 'children'>;
export type DatePickerProps = Trigger & {
  value?: string;
  defaultValue?: string;
  onChange?: (day: string) => void;
};
export type DateRangePickerProps = Trigger & {
  value?: DateRange | null;
  defaultValue?: DateRange | null;
  onChange?: (range: DateRange | null) => void;
  presets?: readonly { label: string; range: DateRange }[];
};
export function DatePicker({ value, defaultValue = '', onChange, ...props }: DatePickerProps) {
  const [day, set] = useValue(value, defaultValue, onChange);
  return (
    <Picker
      {...props}
      selection={day ? { start: day, end: day } : null}
      commit={(range) => set(range?.start ?? '')}
    />
  );
}
export function DateRangePicker({
  value,
  defaultValue = null,
  onChange,
  presets = [],
  ...props
}: DateRangePickerProps) {
  const [range, set] = useValue(value, defaultValue, onChange);
  return <Picker {...props} selection={range} commit={set} presets={presets} />;
}
function Picker({
  label,
  initialDay,
  locale = 'en-US',
  disabled,
  isDisabled,
  selection,
  commit,
  presets,
  ...trigger
}: Trigger & {
  selection: DateRange | null;
  commit: (next: DateRange | null) => void;
  presets?: DateRangePickerProps['presets'];
}) {
  const [open, show] = useState(false);
  // Supply the local default at invocation, before the popover runs autofocus.
  // Inline calendars still defer today's date until hydration.
  const showing = useRef(false);
  const [today, setToday] = useState('');
  const [start, begin] = useState('');
  const [error, fail] = useState(false);
  function toggle(next: boolean) {
    showing.current = next;
    if (next) setToday(key(new Date()));
    show(next);
    begin('');
    fail(false);
  }
  function choose(range: DateRange | null) {
    if (disabled) return;
    if (range) {
      if (!valid(range.start) || !valid(range.end) || range.start > range.end) {
        fail(true);
        return;
      }
      if (isDisabled)
        for (let d = range.start; d <= range.end; d = shift(d, 1)) {
          if (isDisabled(d)) {
            fail(true);
            return;
          }
          if (d === range.end) break;
        }
    }
    commit(range);
    toggle(false);
  }
  const summary = selection
    ? format(selection.start, locale) + (presets ? ' – ' + format(selection.end, locale) : '')
    : label;
  return (
    <Popover.Root open={open && !disabled} onOpenChange={toggle}>
      <Popover.Trigger asChild>
        <Button {...trigger} disabled={disabled} aria-label={selection ? `${label}: ${summary}` : label}>
          {summary}
        </Button>
      </Popover.Trigger>
      <Popover.Content
        aria-label={label}
        className="dm-date-panel"
        onCloseAutoFocus={(event) => {
          // Radix schedules unmount focus after removal. A newer picker or an
          // outside control may already own focus when the old callback runs.
          const doc = (event.target as HTMLElement).ownerDocument;
          if (showing.current || (doc.activeElement && doc.activeElement !== doc.body)) event.preventDefault();
        }}
        onOpenAutoFocus={(e) => {
          const day = (e.target as HTMLElement).querySelector<HTMLElement>('.dm-days [tabindex="0"]');
          if (day) {
            e.preventDefault();
            day.focus();
          }
        }}
      >
        {presets && (
          <span role="status">{start ? `From ${format(start, locale)} · Choose end` : 'Choose start'}</span>
        )}
        <Calendar
          label={label}
          locale={locale}
          isDisabled={isDisabled}
          initialDay={initialDay || today}
          value={start || selection?.start || ''}
          range={start ? undefined : (selection ?? undefined)}
          onChange={(day) => {
            if (presets && !start) {
              begin(day);
              fail(false);
            } else choose({ start: start || day, end: day });
          }}
        />
        {error && (
          <span role="alert" className="dm-error">
            Choose an available end on or after the start.
          </span>
        )}
        <div className="dm-cluster">
          {presets?.map((p) => (
            <Button key={p.label} onClick={() => choose(p.range)}>
              {p.label}
            </Button>
          ))}
          <Button onClick={() => choose(null)}>Clear</Button>
        </div>
      </Popover.Content>
    </Popover.Root>
  );
}
