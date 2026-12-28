'use client';
import { Label, Textarea } from '@darkmatter-ui/react';
export default function Example() {
  return (
    <>
      <Label>
        Field notes
        <Textarea rows={3} defaultValue="Check tide marks" />
      </Label>
    </>
  );
}
