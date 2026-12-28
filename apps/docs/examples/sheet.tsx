'use client';
import { Input, Label, Sheet } from '@darkmatter-ui/react';
export default function Example() {
  return (
    <>
      <Sheet title="Settings" description="Map properties">
        <Label>
          Title
          <Input defaultValue="Bay" />
        </Label>
      </Sheet>
    </>
  );
}
