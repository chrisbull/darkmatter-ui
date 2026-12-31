'use client';
import { useState } from 'react';
import { EventCalendar, type CalendarEvent } from '@darkmatter-ui/react';
export default function Example() {
  const [events, set] = useState<CalendarEvent[]>([
    {
      id: 'a',
      date: '2027-03-10',
      time: '10:00',
      endTime: '11:00',
      title: 'Trail survey',
      resource: 'Team A',
      repeat: 'weekly',
    },
  ]);
  return (
    <div style={{ width: '100%', minWidth: 0 }}>
      <EventCalendar date="2027-03-10" events={events} onChange={(_, next) => set([next])} />
      <output>
        {events[0].time}–{events[0].endTime}
      </output>
    </div>
  );
}
