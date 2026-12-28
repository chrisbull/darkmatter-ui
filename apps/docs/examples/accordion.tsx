'use client';
import { Accordion } from '@darkmatter-ui/react';
export default function Example() {
  return (
    <>
      <Accordion
        items={[
          { id: 'north', label: 'North trail', content: 'Open year-round' },
          { id: 'south', label: 'South trail', content: 'Closed at high tide' },
        ]}
      />
    </>
  );
}
