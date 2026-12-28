'use client';
import { useState } from 'react';
import { Button, Empty } from '@darkmatter-ui/react';
export default function Example() {
  const [active, set] = useState(false);
  return (
    <>
      {active ? (
        <output>Pin 1 · Harbor</output>
      ) : (
        <Empty
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexWrap: 'wrap',
            gap: 'calc(2 * var(--dm-space))',
          }}
        >
          <span>No pins yet.</span>
          <Button onClick={() => set(true)}>Add pin</Button>
        </Empty>
      )}
    </>
  );
}
