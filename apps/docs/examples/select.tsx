'use client';
import { Label, Select } from '@darkmatter-ui/react';
export default function Example() {
  return (
    <>
      <Label>
        Paper
        <Select>
          <option>Letter</option>
          <option>Legal</option>
          <option>Tabloid</option>
        </Select>
      </Label>
    </>
  );
}
