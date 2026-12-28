'use client';
import { useState } from 'react';
import { Button, ButtonGroup } from '@darkmatter-ui/react';
export default function Example() {
  const [count, set] = useState(1);
  return (
    <>
      <ButtonGroup label="Map zoom">
        <Button disabled={count === 1} onClick={() => set(count - 1)}>
          Zoom out
        </Button>
        <output>{count}×</output>
        <Button onClick={() => set(count + 1)}>Zoom in</Button>
      </ButtonGroup>
    </>
  );
}
