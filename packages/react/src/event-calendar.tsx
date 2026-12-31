'use client';
import { useState, type ReactNode, type DragEvent } from 'react';
import { Button } from './controls.js';
import { part } from './parts.js';

export type CalendarEvent = {
  id: string;
  title: string;
  date: string;
  endDate?: string;
  time?: string;
  endTime?: string;
  repeat?: 'daily' | 'weekly' | 'monthly' | 'yearly';
  until?: string;
  except?: readonly string[];
  resource?: string;
  detail?: ReactNode;
};
type View = 'agenda' | 'month' | 'week' | 'day' | 'resources';
const iso = (date: Date) => date.toISOString().slice(0, 10);
function shift(day: string, amount: number) {
  const date = new Date(day);
  date.setUTCDate(date.getUTCDate() + amount);
  return iso(date);
}
const distance = (from: string, to: string) => (Date.parse(to) - Date.parse(from)) / 86400000;
const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
const clock = (value: number) =>
  String(Math.floor(value / 60)).padStart(2, '0') + ':' + String(value % 60).padStart(2, '0');

// Work in calendar days, without device time zone conversion or DST shifts.
function occurrences(event: CalendarEvent, first: string, length: number) {
  const span = event.endDate ? Math.max(0, distance(event.date, event.endDate)) : 0;
  const result: CalendarEvent[] = [];
  const last = shift(first, length - 1);
  if (!event.repeat) return event.date <= last && (event.endDate ?? event.date) >= first ? [event] : [];
  const start = Math.max(-span, distance(first, event.date));
  for (let i = start; i < length; i++) {
    const date = shift(first, i);
    if (event.until && date > event.until) break;
    if (event.except?.includes(date)) continue;
    if (event.repeat === 'weekly' && distance(event.date, date) % 7) continue;
    if (event.repeat === 'monthly' && date.slice(8) !== event.date.slice(8)) continue;
    if (event.repeat === 'yearly' && date.slice(5) !== event.date.slice(5)) continue;
    result.push({ ...event, date, endDate: span ? shift(date, span) : undefined });
  }
  return result;
}
const keyOf = (event: CalendarEvent) => JSON.stringify([event.id, event.date]);
const timed = (item: CalendarEvent) => !!item.time && (!item.endDate || item.date === item.endDate);
function arrange(events: CalendarEvent[]) {
  // Lay out overlapping intervals in parallel columns. A gap starts a new set.
  const groups: {
    end: number;
    ends: number[];
    entries: { item: CalendarEvent; start: number; end: number; column: number }[];
  }[] = [];
  for (const item of events.filter(timed)) {
    const start = minutes(item.time!);
    const end = Math.min(1440, Math.max(start + 30, item.endTime ? minutes(item.endTime) : start + 60));
    let group = groups.at(-1);
    if (!group || group.end <= start) {
      group = { end, ends: [], entries: [] };
      groups.push(group);
    }
    const free = group.ends.findIndex((value) => value <= start);
    const column = free < 0 ? group.ends.length : free;
    group.ends[column] = end;
    group.end = Math.max(group.end, end);
    group.entries.push({ item, start, end, column });
  }
  return groups.flatMap((group) =>
    group.entries.map((entry) => ({ ...entry, columns: group.ends.length })),
  );
}
type Props = {
  events: readonly CalendarEvent[];
  date: string;
  defaultView?: View;
  onSelect?: (event: CalendarEvent) => void;
  onMove?: (event: CalendarEvent, date: string) => void;
  onChange?: (event: CalendarEvent, next: CalendarEvent) => void;
  locale?: string;
};
export function EventCalendar({
  events,
  date,
  defaultView = 'agenda',
  onSelect,
  onMove,
  onChange,
  locale = 'en',
}: Props) {
  const [view, choose] = useState(defaultView);
  const [current, set] = useState(date);
  const month = current.slice(0, 7) + '-01';
  const week = shift(current, -new Date(current).getUTCDay());
  const first = view === 'month' ? month : view === 'day' ? current : week;
  const length =
    view === 'month'
      ? new Date(Date.UTC(+month.slice(0, 4), +month.slice(5, 7), 0)).getUTCDate()
      : view === 'day'
        ? 1
        : 7;
  const days = Array.from({ length }, (_, i) => shift(first, i));
  const visible = events
    .flatMap((event) => occurrences(event, first, length))
    .sort((a, b) => (a.date + (a.time ?? '')).localeCompare(b.date + (b.time ?? '')));
  const resource = (item: CalendarEvent) => item.resource ?? 'Unassigned';
  const resources = [...new Set(visible.map(resource))];
  const labels = new Intl.DateTimeFormat(locale, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
  function move(step: number) {
    if (view !== 'month') return set(shift(current, step * length));
    const next = new Date(first);
    next.setUTCMonth(next.getUTCMonth() + step);
    set(iso(next));
  }
  function reschedule(event: CalendarEvent, day: string, time?: number) {
    if (!onChange) return onMove?.(event, day);
    const next = { ...event, date: day };
    if (event.endDate) next.endDate = shift(day, distance(event.date, event.endDate));
    if (time !== undefined && event.time) {
      next.time = clock(time);
      if (event.endTime)
        next.endTime = clock(Math.min(1439, time + minutes(event.endTime) - minutes(event.time)));
    }
    onChange(event, next);
  }
  function drag(e: DragEvent, event: CalendarEvent) {
    e.dataTransfer.setData('text/plain', keyOf(event));
  }
  function drop(e: DragEvent, group: string, time?: number) {
    const item = visible.find((item) => keyOf(item) === e.dataTransfer.getData('text/plain'));
    if (!item) return;
    e.preventDefault();
    e.stopPropagation();
    if (view === 'resources') onChange?.(item, { ...item, resource: group });
    else reschedule(item, group, time);
  }
  const movable = !!(onChange || onMove);
  function card(event: CalendarEvent) {
    const title = (
      <>
        {view === 'resources' && labels.format(new Date(event.date))} {event.time} {event.title}
      </>
    );
    return (
      <div
        className="dm-calendar-event"
        key={keyOf(event)}
        draggable={movable}
        onDragStart={(e) => drag(e, event)}
      >
        {onSelect ? (
          <Button variant="ghost" onClick={() => onSelect(event)}>
            {title}
          </Button>
        ) : (
          title
        )}
        {event.detail}
        {movable && (
          <input
            type="date"
            aria-label={'Move ' + event.title}
            value={event.date}
            onChange={(e) => {
              if (e.target.value) reschedule(event, e.target.value);
            }}
          />
        )}
        {onChange && event.time && (
          <>
            <input
              type="time"
              aria-label={'Start ' + event.title}
              value={event.time}
              onChange={(e) => {
                if (e.target.value) reschedule(event, event.date, minutes(e.target.value));
              }}
            />
            <input
              type="time"
              aria-label={'End ' + event.title}
              min={event.time}
              value={event.endTime ?? ''}
              onChange={(e) => {
                if (e.target.value > event.time!) onChange?.(event, { ...event, endTime: e.target.value });
              }}
            />
          </>
        )}
        {onChange && !event.time && (
          <input
            type="date"
            aria-label={'Through ' + event.title}
            min={event.date}
            value={event.endDate ?? event.date}
            onChange={(e) => {
              if (e.target.value >= event.date) onChange(event, { ...event, endDate: e.target.value });
            }}
          />
        )}
      </div>
    );
  }
  const timeline = view === 'week' || view === 'day';
  const forDay = (day: string) =>
    visible.filter((event) => event.date <= day && (event.endDate ?? event.date) >= day);
  const groups =
    view === 'resources' ? resources : days.filter((day) => view !== 'agenda' || forDay(day).length);
  return (
    <section className={part('event-calendar')} aria-label="Events">
      <header>
        <Button aria-label="Previous" onClick={() => move(-1)}>
          ‹
        </Button>
        <Button onClick={() => set(date)}>Today</Button>
        <Button aria-label="Next" onClick={() => move(1)}>
          ›
        </Button>
        <select
          aria-label="Calendar view"
          className="dm-input dm-ui"
          value={view}
          onChange={(e) => choose(e.target.value as View)}
        >
          {['agenda', 'month', 'week', 'day', 'resources'].map((name) => (
            <option key={name} value={name}>
              {name[0].toUpperCase() + name.slice(1)}
            </option>
          ))}
        </select>
      </header>
      <p aria-live="polite">
        {labels.format(new Date(first))} {length > 1 && '– ' + labels.format(new Date(days[length - 1]))} ·{' '}
        {first.slice(0, 4)}
      </p>
      <div className="dm-calendar-period" data-view={view}>
        {groups.map((group, i) => {
          const items =
            view === 'resources' ? visible.filter((item) => resource(item) === group) : forDay(group);
          return (
            <section
              key={group}
              style={
                i === 0 && view === 'month'
                  ? { gridColumnStart: new Date(first).getUTCDay() + 1 }
                  : undefined
              }
              onDragOver={(e) => {
                if (movable) e.preventDefault();
              }}
              onDrop={(e) => drop(e, group)}
            >
              <strong>{view === 'resources' ? group : labels.format(new Date(group))}</strong>
              {timeline && (
                <div
                  className="dm-calendar-timeline"
                  onDrop={(e) =>
                    drop(
                      e,
                      group,
                      Math.max(
                        0,
                        Math.min(
                          1425,
                          Math.floor((e.clientY - e.currentTarget.getBoundingClientRect().top) / 15) * 15,
                        ),
                      ),
                    )
                  }
                >
                  {Array.from({ length: 24 }, (_, hour) => (
                    <span key={hour} aria-hidden>
                      {clock(hour * 60)}
                    </span>
                  ))}
                  {arrange(items).map(({ item, column, columns, start, end }) => (
                    <div
                      key={keyOf(item)}
                      className="dm-calendar-slot"
                      draggable={movable}
                      onDragStart={(e) => drag(e, item)}
                      style={{
                        top: start,
                        height: end - start,
                        left: (column * 100) / columns + '%',
                        width: 100 / columns + '%',
                      }}
                    >
                      {item.time} {item.title}
                    </div>
                  ))}
                </div>
              )}
              {items.map(card)}
            </section>
          );
        })}
        {!groups.length && <p>No events</p>}
      </div>
    </section>
  );
}
