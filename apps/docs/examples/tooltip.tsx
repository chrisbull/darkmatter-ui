'use client';
import { Button, Tooltip } from '@darkmatter-ui/react';
import { useState } from 'react';
export default function Example() {
  const [active, set] = useState(false);
  return (
    <>
      <Tooltip.Root>
        <Tooltip.Trigger asChild>
          <Button onClick={() => set(!active)}>Snap {active ? 'on' : 'off'}</Button>
        </Tooltip.Trigger>
        <Tooltip.Content>Align points to the grid</Tooltip.Content>
      </Tooltip.Root>
    </>
  );
}
