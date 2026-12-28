'use client';
import { Checkbox, Label } from '@darkmatter-ui/react';
export default function Example() {
  return (
    <>
      <Label>
        <Checkbox defaultChecked="indeterminate" /> Include all maps
      </Label>
    </>
  );
}
