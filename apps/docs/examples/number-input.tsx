'use client';
import { Label, NumberInput } from '@darkmatter-ui/react';
export default function Example() {
  return (
    <>
      <Label>
        Copies
        <NumberInput min={5} max={100} step={5} defaultValue={15} />
      </Label>
    </>
  );
}
