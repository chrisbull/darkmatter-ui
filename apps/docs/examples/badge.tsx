'use client';
import { useState } from 'react';
import { Badge, Button } from '@darkmatter-ui/react';
export default function Example() {
  const [active, set] = useState(false);
  return (
    <>
      <Badge tone={active ? 'success' : 'warning'}>{active ? 'Verified' : 'Pending'}</Badge>
      <Button onClick={() => set(!active)}>Change status</Button>
    </>
  );
}
