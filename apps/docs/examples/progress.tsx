'use client';
import { useState } from 'react';
import { Button, Progress } from '@darkmatter-ui/react';
export default function Example() {
  const [count, set] = useState(1);
  return (
    <>
      <Progress value={count} max={4} aria-label="Tiles" />
      <output>{count} of 4</output>
      <Button onClick={() => set((count % 4) + 1)}>Export batch</Button>
    </>
  );
}
