'use client';
import { useState } from 'react';
import { Button, Typography } from '@darkmatter-ui/react';
export default function Example() {
  const [active, set] = useState(false);
  return (
    <>
      <Typography as="h2" size={active ? 'body' : 'title'}>
        Survey notes
      </Typography>
      <Button onClick={() => set(!active)}>Change size</Button>
    </>
  );
}
