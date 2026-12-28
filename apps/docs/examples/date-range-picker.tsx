'use client';
import { DateRangePicker } from '@darkmatter-ui/react';
export default function Example() {
  return (
    <>
      <DateRangePicker label="Report dates" defaultValue={{ start: '2026-03-07', end: '2026-03-10' }} />
    </>
  );
}
