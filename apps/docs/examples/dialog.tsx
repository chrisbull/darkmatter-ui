'use client';
import { Button, Dialog } from '@darkmatter-ui/react';
export default function Example() {
  return (
    <>
      <Dialog.Root>
        <Dialog.Trigger asChild>
          <Button>Review</Button>
        </Dialog.Trigger>
        <Dialog.Content>
          <Dialog.Title>Review map</Dialog.Title>
          <Dialog.Description>Two paths have changed.</Dialog.Description>
          <Dialog.Close asChild>
            <Button>Done</Button>
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Root>
    </>
  );
}
