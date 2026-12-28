'use client';
import { useState } from 'react';
import { Button } from '@darkmatter-ui/react';
export default function Example() {
  const [count, set] = useState(1);
  return (
    <>
      <Button variant="primary" disabled={count === 4} onClick={() => set(count + 1)}>
        Reserve seat · {count} of 4
      </Button>
    </>
  );
}
