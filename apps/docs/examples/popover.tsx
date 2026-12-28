'use client';
import { useState } from 'react';
import { Button, Label, Popover, Switch } from '@darkmatter-ui/react';
export default function Example() {
  const [active, set] = useState(false);
  return (
    <>
      <Popover.Root>
        <Popover.Trigger asChild>
          <Button>Layers · {active ? 'on' : 'off'}</Button>
        </Popover.Trigger>
        <Popover.Content aria-label="Layers">
          <Label>
            <Switch checked={active} onChange={(e) => set(e.target.checked)} /> Terrain
          </Label>
        </Popover.Content>
      </Popover.Root>
    </>
  );
}
