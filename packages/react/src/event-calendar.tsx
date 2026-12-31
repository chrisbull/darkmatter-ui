'use client';
import { useState, type ReactNode } from 'react';
import { Button } from './controls.js';
import { part } from './parts.js';

export type CalendarEvent = {
  id: string;
  title: string;
  date: string;
  time?: string;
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
export function EventCalendar({
  events,
  date,
  defaultView = 'agenda',
  onSelect,
  onMove,
  locale = 'en',
}: {
  events: readonly CalendarEvent[];
  date: string;
  defaultView?: View;
  onSelect?: (event: CalendarEvent) => void;
  onMove?: (event: CalendarEvent, date: string) => void;
  locale?: string;
}) {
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
    .filter((event) => days.includes(event.date))
    .sort((a, b) => (a.date + (a.time ?? '')).localeCompare(b.date + (b.time ?? '')));
  const resources = [...new Set(visible.map((item) => item.resource ?? 'Unassigned'))];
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
  function card(event: CalendarEvent) {
    const title = (
      <>
        {event.time} {event.title}
      </>
    );
    return (
      <div
        className="dm-calendar-event"
        key={event.id}
        draggable={!!onMove}
        onDragStart={(e) => e.dataTransfer.setData('text/plain', event.id)}
      >
        {onSelect ? (
          <Button variant="ghost" onClick={() => onSelect(event)}>
            {title}
          </Button>
        ) : (
          title
        )}
        {event.detail}
        {onMove && (
          <input
            type="date"
            aria-label={'Move ' + event.title}
            value={event.date}
            onChange={(e) => {
              if (e.target.value) onMove(event, e.target.value);
            }}
          />
        )}
      </div>
    );
  }
  const groups =
    view === 'resources'
      ? resources
      : days.filter((day) => view !== 'agenda' || visible.some((event) => event.date === day));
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
        {groups.map((group, i) => (
          <section
            key={group}
            style={
              i === 0 && view === 'month' ? { gridColumnStart: new Date(first).getUTCDay() + 1 } : undefined
            }
            onDragOver={(e) => {
              if (onMove && view !== 'resources') e.preventDefault();
            }}
            onDrop={(e) => {
              const event = visible.find((item) => item.id === e.dataTransfer.getData('text/plain'));
              if (event && view !== 'resources') onMove?.(event, group);
            }}
          >
            <strong>{view === 'resources' ? group : labels.format(new Date(group))}</strong>
            {visible
              .filter((item) =>
                view === 'resources' ? (item.resource ?? 'Unassigned') === group : item.date === group,
              )
              .map(card)}
          </section>
        ))}
        {!groups.length && <p>No events</p>}
      </div>
    </section>
  );
}
