'use client';
import { useState } from 'react';
import { Alert, Button } from '@darkmatter-ui/react';
export default function Example() {
  const [active, set] = useState(false);
  return (
    <>
      {active ? (
        <output>Map synced</output>
      ) : (
        <Alert
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexWrap: 'wrap',
            gap: 'calc(2 * var(--dm-space))',
          }}
        >
          <span>Sync interrupted.</span>
          <Button onClick={() => set(true)}>Retry</Button>
        </Alert>
      )}
    </>
  );
}
