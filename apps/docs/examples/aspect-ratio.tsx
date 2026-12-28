'use client';
import { useState } from 'react';
import { AspectRatio, Button } from '@darkmatter-ui/react';
export default function Example() {
  const [active, set] = useState(false);
  return (
    <>
      <AspectRatio
        ratio={active ? 1 : 2}
        style={{ width: 180, background: 'var(--dm-hover)', display: 'grid', placeItems: 'center' }}
      >
        {active ? '1:1' : '2:1'}
      </AspectRatio>
      <Button onClick={() => set(!active)}>Change crop</Button>
    </>
  );
}
