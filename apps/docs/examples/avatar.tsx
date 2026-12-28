'use client';
import { useState } from 'react';
import { Avatar, Button } from '@darkmatter-ui/react';
export default function Example() {
  const [active, set] = useState(false);
  return (
    <>
      <Avatar.Root role="img" aria-label={active ? 'Kai Tan' : 'River Lee'}>
        <Avatar.Fallback>{active ? 'KT' : 'RL'}</Avatar.Fallback>
      </Avatar.Root>
      <Button onClick={() => set(!active)}>Change owner</Button>
    </>
  );
}
