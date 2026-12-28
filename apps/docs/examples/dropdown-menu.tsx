'use client';
import { useState } from 'react';
import { Button, DropdownMenu } from '@darkmatter-ui/react';
export default function Example() {
  const [active, set] = useState(false);
  return (
    <>
      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild>
          <Button>Actions</Button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Content aria-label="Actions">
          <DropdownMenu.Item onSelect={() => set(!active)}>{active ? 'Unpin' : 'Pin'}</DropdownMenu.Item>
          <DropdownMenu.Item disabled>Delete</DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Root>
      <output>{active ? 'Pinned' : 'Not pinned'}</output>
    </>
  );
}
