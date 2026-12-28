'use client';
import { useState } from 'react';
import { Button, Toast } from '@darkmatter-ui/react';
export default function Example() {
  const [active, set] = useState(false);
  return (
    <>
      <Button onClick={() => set(true)}>Save</Button>
      <Toast open={active} onOpenChange={set} duration={5000}>
        Saved locally
      </Toast>
    </>
  );
}
