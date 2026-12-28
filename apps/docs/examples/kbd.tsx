'use client';
import { useState } from 'react';
import { Button, Kbd } from '@darkmatter-ui/react';
export default function Example() {
  const [active, set] = useState(false);
  return (
    <>
      <Button onClick={() => set(!active)}>
        {active ? 'Hide' : 'Show'} scale <Kbd>Enter</Kbd>
      </Button>
      {active && <output>1:5000</output>}
    </>
  );
}
