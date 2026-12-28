'use client';
import { useState } from 'react';
import { Button, Skeleton } from '@darkmatter-ui/react';
export default function Example() {
  const [active, set] = useState(false);
  return (
    <>
      <div aria-busy={!active}>
        {active ? 'Harbor pilot' : <Skeleton style={{ width: 140, height: 16 }} />}
      </div>
      <Button onClick={() => set(!active)}>Toggle loading</Button>
    </>
  );
}
