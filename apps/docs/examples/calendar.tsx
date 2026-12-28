'use client';
import { useState } from 'react';
import { Calendar } from '@darkmatter-ui/react';
export default function Example() {
  const [day, set] = useState('Choose a day');
  return (
    <div
      className="dm-ui"
      style={{ display: 'grid', justifyItems: 'center', gap: 'calc(2 * var(--dm-space))' }}
    >
      <Calendar
        label="Survey"
        initialDay="2026-03-07"
        isDisabled={(day) => day === '2026-03-08'}
        onChange={set}
      />
      <output>{day}</output>
    </div>
  );
}
