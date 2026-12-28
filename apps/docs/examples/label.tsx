'use client';
import { useId } from 'react';
import { Input, Label } from '@darkmatter-ui/react';
export default function Example() {
  const id = useId();
  return (
    <div
      style={{ display: 'grid', gap: 'calc(1.5 * var(--dm-space))', width: 'min(100%, 300px)' }}
      className="dm-ui"
    >
      <Label htmlFor={id}>Region</Label>
      <Input id={id} placeholder="North shore" />
    </div>
  );
}
