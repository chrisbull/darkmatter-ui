'use client';
import { EventCalendar } from '@darkmatter-ui/react';
export default function Example() {
  return (
    <EventCalendar
      date="2027-03-10"
      events={[{ id: 'a', date: '2027-03-10', time: '10:00', title: 'Trail survey', resource: 'Team A' }]}
    />
  );
}
