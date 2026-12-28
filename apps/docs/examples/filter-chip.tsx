'use client';
import { useState } from 'react';
import { Button, FilterChip } from '@darkmatter-ui/react';
export default function Example() {
  const [value, set] = useState('Open');
  return (
    <>
      {value ? (
        <FilterChip
          field="Status"
          operator="is"
          value={value}
          onEdit={() => set(value === 'Open' ? 'Done' : 'Open')}
          onRemove={() => set('')}
        />
      ) : (
        <Button onClick={() => set('Open')}>Add filter</Button>
      )}
    </>
  );
}
